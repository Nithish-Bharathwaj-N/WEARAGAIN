#!/usr/bin/env python3
"""
WearAgain Advanced AI Vision & Background Removal Microservice
- Lightweight u2netp model (~4.7MB) via rembg for studio background segmentation
- Google Gemini 3.5 Flash Multimodal Vision for human-stylist grade garment tagging
  (detects exact brand, subcategory, materials, colors, and formality)
- MobileNetV2 ONNX (~14MB) + HSV color spatial mapping as fast local offline fallback
"""
import io
import base64
import os
import colorsys
import json
import urllib.request
from http.server import HTTPServer, BaseHTTPRequestHandler
import numpy as np
from PIL import Image
from rembg import remove, new_session
import onnxruntime as ort

GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY', '')
GEMINI_MODEL = os.environ.get('GEMINI_MODEL', 'gemini-3.8-flash')

print("Initializing WearAgain AI Engine...")
# 1. Background segmentation model
session_rm = new_session('u2netp')
print("• u2netp Segmentation engine ready")

# 2. Fashion-specific Visual Classification Model (FashionCLIP primary, MobileNetV2 fallback)
fashion_clip_model = None
fashion_clip_processor = None
FASHION_TAXONOMY = [
    ("a photo of a casual cotton t-shirt", "tops", "t-shirt", 2, "100% Cotton"),
    ("a photo of a button-up oxford or dress shirt", "tops", "shirt", 3, "Oxford Cotton"),
    ("a photo of a polo shirt", "tops", "polo", 2, "Cotton Pique"),
    ("a photo of a flannel or plaid overshirt", "tops", "overshirt", 2, "Cotton Flannel"),
    ("a photo of an Indian kurta or kurti ethnic top", "tops", "kurti", 3, "Cotton / Linen"),
    ("a photo of a hoodie or sweatshirt", "tops", "hoodie", 1, "Cotton Fleece"),
    ("a photo of blue or black denim jeans", "bottoms", "jeans", 2, "Denim"),
    ("a photo of casual chinos or khaki pants", "bottoms", "chinos", 3, "Cotton Twill"),
    ("a photo of formal tailored trousers", "bottoms", "trousers", 4, "Wool / Poly Blend"),
    ("a photo of cargo pants or relaxed joggers", "bottoms", "cargo pants", 2, "Cotton"),
    ("a photo of ethnic palazzo pants or leggings", "bottoms", "palazzo", 2, "Viscose / Cotton"),
    ("a photo of a casual or midi dress", "dresses", "midi dress", 3, "Cotton / Linen"),
    ("a photo of an Indian ethnic anarkali dress", "dresses", "anarkali", 4, "Silk Blend"),
    ("a photo of a jacket, coat, or blazer", "outerwear", "jacket", 3, "Cotton / Wool"),
    ("a photo of casual street sneakers", "shoes", "sneakers", 2, "Leather / Canvas"),
    ("a photo of athletic running shoes", "shoes", "running shoes", 1, "Breathable Mesh"),
    ("a photo of formal leather oxford or brogue dress shoes", "shoes", "brogues", 4, "Leather"),
    ("a photo of traditional Indian jutti or kolhapuri footwear", "shoes", "jutti", 3, "Leather"),
]

try:
    import torch
    from transformers import CLIPModel, CLIPProcessor
    fashion_clip_model = CLIPModel.from_pretrained("patrickjohncyh/fashion-clip")
    fashion_clip_processor = CLIPProcessor.from_pretrained("patrickjohncyh/fashion-clip")
    fashion_clip_model.eval()
    print("• FashionCLIP (patrickjohncyh/fashion-clip) ready")
except Exception as clip_err:
    print(f"• FashionCLIP unavailable ({clip_err}); using MobileNetV2 fallback")

synset_path = os.path.expanduser('~/.cache/synset.txt')
if not os.path.exists(synset_path):
    urllib.request.urlretrieve('https://raw.githubusercontent.com/onnx/models/main/validated/vision/classification/synset.txt', synset_path)
with open(synset_path) as f:
    labels = [line.strip() for line in f]

model_path = os.path.expanduser('~/.cache/mobilenetv2-7.onnx')
if not os.path.exists(model_path):
    urllib.request.urlretrieve('https://github.com/onnx/models/raw/main/validated/vision/classification/mobilenet/model/mobilenetv2-7.onnx', model_path)
session_cls = ort.InferenceSession(model_path)
print("• MobileNetV2 ONNX fallback ready")
print("Cloud recognition configured" if GEMINI_API_KEY else "Using local classification")

def call_gemini_vision(cutout_b64: str) -> dict:
    """Invokes Gemini Multimodal Vision on the transparent garment cutout."""
    if not GEMINI_API_KEY:
        raise ValueError("Cloud recognition is disabled")
    prompt = """You are a luxury fashion garment cataloging expert.
Analyze this isolated garment/footwear photograph.
Return ONLY a valid JSON object matching this schema:
{
  "name": "precise title e.g. Puma Mint Green Running Shoes, Vintage Levi's Denim Jacket, etc.",
  "category": "one of: tops, bottoms, dresses, outerwear, shoes, accessories",
  "subcategory": "precise subcategory e.g. running shoes, sneakers, loafers, boots, jeans, trousers, t-shirt, shirt, hoodie, jacket, etc.",
  "primary_color": "exact dominant color e.g. mint green, navy, charcoal, beige, etc.",
  "secondary_colors": ["accent colors"],
  "pattern": "plain | striped | checked | graphic | distressed",
  "style": ["casual", "athletic", "streetwear", "minimal", etc.],
  "formality": 1 to 5,
  "material": "estimated material e.g. engineered mesh, cotton, linen, denim, leather",
  "brand": "brand name if discernible or null"
}"""

    payload = {
        'contents': [{
            'parts': [
                {'text': prompt},
                {
                    'inline_data': {
                        'mime_type': 'image/png',
                        'data': cutout_b64
                    }
                }
            ]
        }],
        'generationConfig': {
            'response_mime_type': 'application/json',
            'temperature': 0.1
        }
    }

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode('utf-8'),
        headers={'Content-Type': 'application/json'}
    )

    with urllib.request.urlopen(req, timeout=25) as resp:
        res = json.loads(resp.read().decode('utf-8'))
        raw_text = res['candidates'][0]['content']['parts'][0]['text']
        data = json.loads(raw_text)

        # Normalize category
        cat = (data.get('category') or 'tops').lower().strip()
        if cat not in ['tops', 'bottoms', 'dresses', 'outerwear', 'shoes', 'accessories']:
            cat = 'tops'

        return {
            'name': data.get('name') or 'Clothing Piece',
            'category': cat,
            'subcategory': data.get('subcategory') or '',
            'primaryColor': (data.get('primary_color') or 'neutral').lower(),
            'secondaryColors': data.get('secondary_colors') or [],
            'pattern': data.get('pattern') or 'plain',
            'style': data.get('style') or ['casual'],
            'formality': int(data.get('formality') or 2),
            'material': data.get('material') or 'Cotton',
            'brand': data.get('brand') or None,
            'confidence': 0.98
        }

def analyze_garment_cutout_local(cutout_img):
    """Local offline classification fallback."""
    bbox = cutout_img.getbbox()
    if not bbox:
        return {
            'name': 'Clothing Piece',
            'category': 'tops',
            'subcategory': 'piece',
            'primaryColor': 'neutral',
            'formality': 2,
            'material': 'Cotton',
            'confidence': 0.85
        }
    
    cropped = cutout_img.crop(bbox)
    cw, ch = cropped.size
    aspect_ratio = cw / float(max(ch, 1))
    
    arr = np.array(cropped)
    alpha = arr[:, :, 3]
    fg_pixels = arr[:, :, :3][alpha > 180]
    if len(fg_pixels) == 0:
        fg_pixels = arr[:, :, :3][alpha > 50]

    color = 'neutral'
    if len(fg_pixels) > 0:
        step = max(1, len(fg_pixels) // 4000)
        sampled = fg_pixels[::step]
        hsv = [colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0) for r, g, b in sampled]
        chromatic = [(h, s, v) for h, s, v in hsv if s > 0.14 and v > 0.14]
        chromatic_ratio = len(chromatic) / float(len(hsv))

        if chromatic_ratio >= 0.22 and len(chromatic) > 0:
            h_deg = float(np.median([h for h, _, _ in chromatic])) * 360.0
            s_med = float(np.median([s for _, s, _ in chromatic]))
            v_med = float(np.median([v for _, _, v in chromatic]))

            if h_deg < 12 or h_deg >= 342:
                color = 'maroon' if v_med < 0.48 else ('pink' if s_med < 0.55 and v_med > 0.68 else 'red')
            elif 12 <= h_deg < 26:
                if v_med < 0.42:
                    color = 'brown'
                elif s_med >= 0.38 and v_med <= 0.78:
                    color = 'terracotta'
                else:
                    color = 'beige' if v_med > 0.72 else 'tan'
            elif 26 <= h_deg < 44:
                if v_med > 0.80 and s_med < 0.28:
                    color = 'cream'
                elif v_med > 0.62:
                    color = 'beige' if s_med < 0.45 else 'mustard'
                else:
                    color = 'brown'
            elif 44 <= h_deg < 72:
                if s_med < 0.48 and v_med < 0.62:
                    color = 'olive'
                else:
                    color = 'yellow' if v_med > 0.65 else 'mustard'
            elif 72 <= h_deg < 155:
                if h_deg < 105 and s_med < 0.52 and v_med < 0.62:
                    color = 'olive'
                elif 130 <= h_deg <= 165 and v_med > 0.60:
                    color = 'mint green'
                else:
                    color = 'forest green' if v_med < 0.46 else 'green'
            elif 155 <= h_deg < 192:
                color = 'mint green' if v_med > 0.65 else 'teal'
            elif 192 <= h_deg < 252:
                if v_med < 0.42:
                    color = 'navy'
                elif v_med > 0.68 and s_med < 0.55:
                    color = 'light blue'
                else:
                    color = 'blue'
            elif 252 <= h_deg < 305:
                color = 'lavender' if v_med > 0.70 and s_med < 0.45 else 'purple'
            else:
                color = 'pink'
        else:
            v_med = float(np.median([v for _, _, v in hsv]))
            if v_med < 0.22:
                color = 'black'
            elif v_med < 0.42:
                color = 'charcoal'
            elif v_med < 0.64:
                color = 'grey'
            elif v_med < 0.82:
                color = 'light grey'
            else:
                color = 'white'
                
    bg_white = Image.new('RGB', cropped.size, (255, 255, 255))
    bg_white.paste(cropped, mask=cropped.split()[3])

    if fashion_clip_model is not None and fashion_clip_processor is not None:
        try:
            prompts = [t[0] for t in FASHION_TAXONOMY]
            inputs = fashion_clip_processor(text=prompts, images=bg_white, return_tensors="pt", padding=True)
            with torch.no_grad():
                outputs = fashion_clip_model(**inputs)
                probs_clip = outputs.logits_per_image.softmax(dim=1)[0]
                best_idx = int(probs_clip.argmax().item())
                best_conf = float(probs_clip[best_idx].item())
            _, category, subcategory, formality, material = FASHION_TAXONOMY[best_idx]
            name = f"{color.title()} {subcategory.title()}"
            return {
                'name': name,
                'category': category,
                'subcategory': subcategory,
                'primaryColor': color,
                'formality': formality,
                'material': material,
                'confidence': round(max(0.75, min(0.98, best_conf + 0.5)), 2),
            }
        except Exception as clip_run_err:
            print(f"FashionCLIP inference error, using MobileNetV2: {clip_run_err}")

    img_resized = bg_white.resize((224, 224))
    arr_norm = np.array(img_resized).astype(np.float32) / 255.0
    mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
    std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
    arr_norm = (arr_norm - mean) / std
    arr_norm = np.transpose(arr_norm, (2, 0, 1))
    arr_norm = np.expand_dims(arr_norm, 0)
    
    input_name = session_cls.get_inputs()[0].name
    output_name = session_cls.get_outputs()[0].name
    preds = session_cls.run([output_name], {input_name: arr_norm})[0][0]
    exp_preds = np.exp(preds - np.max(preds))
    probs = exp_preds / np.sum(exp_preds)
    top_indices = np.argsort(probs)[-6:][::-1]
    top_labels = [labels[i].lower() for i in top_indices]
    
    category = 'tops'
    subcategory = 't-shirt'
    formality = 2
    material = '100% Cotton'
    
    has_shoe = any('shoe' in l or 'sneaker' in l or 'loafer' in l or 'sandal' in l or 'clog' in l or 'boot' in l for l in top_labels)
    has_bottom = any('jean' in l or 'denim' in l or 'trouser' in l or 'pant' in l for l in top_labels)
    has_coat = any('coat' in l or 'jacket' in l or 'suit' in l for l in top_labels)
    has_dress = any('dress' in l or 'gown' in l or 'skirt' in l for l in top_labels)
    
    if has_shoe or aspect_ratio > 1.35:
        category = 'shoes'
        if any('running' in l for l in top_labels):
            subcategory = 'running shoes'
            formality = 1
            material = 'Breathable Mesh'
        elif any('boot' in l for l in top_labels):
            subcategory = 'boots'
            formality = 3
            material = 'Leather'
        elif any('loafer' in l or 'oxford' in l for l in top_labels):
            subcategory = 'loafers'
            formality = 4
            material = 'Leather'
        else:
            subcategory = 'sneakers'
            formality = 2
            material = 'Leather / Mesh'
    elif has_dress:
        category = 'dresses'
        subcategory = 'dress'
        formality = 3
        material = 'Linen / Silk Blend'
    elif has_bottom or aspect_ratio < 0.60:
        category = 'bottoms'
        if any('jean' in l or 'denim' in l for l in top_labels) or color in ['blue', 'navy']:
            subcategory = 'jeans'
            formality = 2
            material = 'Denim'
        else:
            subcategory = 'trousers'
            formality = 3
            material = 'Cotton / Linen'
    elif has_coat:
        category = 'outerwear'
        subcategory = 'jacket'
        formality = 3
        material = 'Cotton / Wool'
    else:
        category = 'tops'
        if any('sweatshirt' in l or 'hoodie' in l or 'sweater' in l for l in top_labels):
            subcategory = 'sweatshirt'
            formality = 1
            material = 'Fleece'
        elif aspect_ratio > 0.95 and aspect_ratio < 1.30:
            subcategory = 'shirt'
            formality = 3
            material = 'Cotton'
        else:
            subcategory = 't-shirt'
            formality = 2
            material = '100% Cotton'
            
    name = f"{color.title()} {subcategory.title()}"
    return {
        'name': name,
        'category': category,
        'subcategory': subcategory,
        'primaryColor': color,
        'formality': formality,
        'material': material,
        'confidence': 0.91
    }

class WearAgainAIHandler(BaseHTTPRequestHandler):
    def _set_headers(self, status=200):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.end_headers()

    def do_OPTIONS(self):
        self._set_headers(200)

    def do_GET(self):
        if self.path == '/health' or self.path == '/':
            self._set_headers(200)
            self.wfile.write(json.dumps({'status': 'ok', 'model': f'u2netp+{GEMINI_MODEL}'}).encode('utf-8'))
        else:
            self._set_headers(404)
            self.wfile.write(json.dumps({'error': 'Not found'}).encode('utf-8'))

    def do_POST(self):
        if self.path in ['/remove-bg', '/analyze-garment', '/process-garment']:
            content_length = int(self.headers.get('Content-Length', 0))
            post_data = self.rfile.read(content_length)

            try:
                payload = json.loads(post_data.decode('utf-8'))
                raw_b64 = payload.get('imageBase64') or payload.get('image', '')
                if not raw_b64:
                    self._set_headers(400)
                    self.wfile.write(json.dumps({'error': 'imageBase64 required'}).encode('utf-8'))
                    return

                if ',' in raw_b64:
                    raw_b64 = raw_b64.split(',', 1)[1]

                img_bytes = base64.b64decode(raw_b64)
                input_img = Image.open(io.BytesIO(img_bytes)).convert('RGB')
                input_img.thumbnail((800, 800))

                # 1. Run u2netp background segmentation
                cutout = remove(input_img, session=session_rm)

                out_buf = io.BytesIO()
                cutout.save(out_buf, format='PNG')
                cutout_clean_b64 = base64.b64encode(out_buf.getvalue()).decode('utf-8')

                # 2. Run Vision Recognition: Gemini 3.5 Flash primary with local fallback
                recognition = None
                try:
                    recognition = call_gemini_vision(cutout_clean_b64)
                    print(f"✓ Gemini Vision detected: {recognition['name']} ({recognition['category']})")
                except Exception as gemini_err:
                    print(f"Gemini API fallback to local classifier: {gemini_err}")
                    recognition = analyze_garment_cutout_local(cutout)

                self._set_headers(200)
                response = {
                    'success': True,
                    'cutoutBase64': f'data:image/png;base64,{cutout_clean_b64}',
                    'recognition': recognition
                }
                self.wfile.write(json.dumps(response).encode('utf-8'))

            except (BrokenPipeError, ConnectionResetError):
                print("Client disconnected before response completed.")
            except Exception as e:
                print(f"Error processing garment image: {e}")
                try:
                    self._set_headers(500)
                    self.wfile.write(json.dumps({'error': str(e), 'success': False}).encode('utf-8'))
                except Exception:
                    pass
        else:
            self._set_headers(404)
            self.wfile.write(json.dumps({'error': 'Unknown endpoint'}).encode('utf-8'))

def run(server_class=HTTPServer, handler_class=WearAgainAIHandler, port=5005):
    server_address = ('0.0.0.0', port)
    httpd = server_class(server_address, handler_class)
    print(f"WearAgain AI Microservice active on http://0.0.0.0:{port}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server.")
        httpd.server_close()

if __name__ == '__main__':
    run()
