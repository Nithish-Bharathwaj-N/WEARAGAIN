import { MatchingFields, matchingAttributes, matchingDetails } from '../../../src/components/wardrobe/MatchingFields';
import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Image as ImageIcon, Sparkles, Check, Wand2, Scissors, Link as LinkIcon, QrCode, Tag, X } from 'lucide-react-native';
import { useWardrobeStore } from '../../../src/store/wardrobeStore';
import { recognizeClothingImage } from '../../../src/lib/ai-provider';
import { removeGarmentBackground } from '../../../src/lib/background-remover';
import { supabase } from '../../../src/lib/supabase';
import { Category, CATEGORIES } from '../../../src/types/database';
import { colors, typography } from '../../../src/theme/colors';
import { Input } from '../../../src/components/ui/Input';
import { Button } from '../../../src/components/ui/Button';
import { Badge } from '../../../src/components/ui/Badge';
import { BotanicalBackdrop } from '../../../src/components/ui/BotanicalBackdrop';

export default function AddClothingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const [more, setMore] = useState(false);
  const { addItem, items } = useWardrobeStore();

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [originalUri, setOriginalUri] = useState<string | null>(null);
  const [cutoutUri, setCutoutUri] = useState<string | null>(null);
  const [useCutout, setUseCutout] = useState(true);
  const [isRemovingBg, setIsRemovingBg] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiConfidence, setAiConfidence] = useState<number | null>(null);

  // URL Import State (#19)
  const [urlModalVisible, setUrlModalVisible] = useState(false);
  const [productUrlInput, setProductUrlInput] = useState('');
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);

  // Form Fields
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>(CATEGORIES.find(c => c.value === params.category)?.value ?? 'other');
  const [subcategory, setSubcategory] = useState('');
  const [primaryColor, setPrimaryColor] = useState('');
  const [brand, setBrand] = useState('');
  const [size, setSize] = useState('');
  const [material, setMaterial] = useState('');
  const [price, setPrice] = useState('');
  const [details, setDetails] = useState(matchingDetails());
  const [formality, setFormality] = useState(2);
  const [saving, setSaving] = useState(false);
  const [bypassDuplicateWarning, setBypassDuplicateWarning] = useState(false);

  const recognitionVersion = useRef(0);

  // Pick from Photo Library (Full size without restrictive cropping)
  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.9,
    });

    if (!result.canceled && result.assets[0].uri) {
      handleImageCaptured(result.assets[0].uri, result.assets[0].fileName || 'clothing.jpg');
    }
  };

  // Capture with Camera (Full size without restrictive cropping)
  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Needed', 'Camera permission is required to capture clothing.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: false,
      quality: 0.9,
    });

    if (!result.canceled && result.assets[0].uri) {
      handleImageCaptured(result.assets[0].uri, 'camera_capture.jpg');
    }
  };

  // Generates a human-readable garment name from AI recognition fields
  const generateSmartName = (rec: {
    brand?: string;
    primaryColor: string;
    subcategory?: string;
    category: string;
    pattern?: string;
  }): string => {
    const colorPart = rec.primaryColor.charAt(0).toUpperCase() + rec.primaryColor.slice(1);
    const sub = (rec.subcategory || rec.category).replace(/-/g, ' ');
    const subPart = sub.charAt(0).toUpperCase() + sub.slice(1);
    const patternPart =
      rec.pattern && rec.pattern !== 'plain'
        ? ` ${rec.pattern.charAt(0).toUpperCase() + rec.pattern.slice(1)}`
        : '';
    const brandPart = rec.brand ? `${rec.brand} ` : '';
    return `${brandPart}${colorPart}${patternPart} ${subPart}`.trim();
  };

  // Duplicate Detection Helper (#14)
  const checkDuplicate = (cat: string, color: string, itemName: string) => {
    const existing = items.filter((i) => !i.archived && i.category === cat);
    const targetWords = itemName.toLowerCase().split(' ').filter((w) => w.length > 3);

    // Check 1: matching words in name and matching color
    const match = existing.find(
      (i) =>
        i.primary_color.toLowerCase() === color.toLowerCase() &&
        targetWords.some((w) => i.name.toLowerCase().includes(w))
    );
    if (match) return match;

    // Check 2: same subcategory + color
    const subMatch = existing.find(
      (i) =>
        i.primary_color.toLowerCase() === color.toLowerCase() &&
        i.subcategory &&
        itemName.toLowerCase().includes(i.subcategory.toLowerCase())
    );
    return subMatch || null;
  };

  // Fetch product metadata via Edge Function with slug-parsing fallback (#19)
  const handleFetchUrl = async () => {
    if (!/^https?:\/\/[^\s/]+\//i.test(productUrlInput.trim())) {
      Alert.alert('URL Required', 'Please enter or paste a valid product link.');
      return;
    }

    setIsFetchingUrl(true);
    try {
      const rawUrl = productUrlInput.trim();
      let resolvedName = '';
      let resolvedBrand = '';
      let resolvedPrice = '';
      let resolvedImageUrl: string | null = null;

      // --- Attempt 1: Supabase Edge Function (fetch real OpenGraph metadata) ---
      try {
        const { data: meta, error: fnErr } = await supabase.functions.invoke('fetch-product-metadata', {
          body: { url: rawUrl },
        });
        if (!fnErr && meta?.success) {
          if (meta.title) resolvedName = meta.title;
          if (meta.brand) resolvedBrand = meta.brand;
          if (meta.price && String(meta.currency || '').toUpperCase() === 'INR') resolvedPrice = String(meta.price);
          if (meta.imageUrl) resolvedImageUrl = meta.imageUrl;
        }
      } catch (fnE) {
        console.warn('fetch-product-metadata edge function unavailable, using slug fallback:', fnE);
      }

      // --- Fallback: Slug heuristics ---
      const url = rawUrl.toLowerCase();

      let guessedCat: Category = /shirt|kurta|kurti|blouse|t-shirt/.test(url) ? 'tops' : 'other';
      if (url.includes('jean') || url.includes('pant') || url.includes('trouser') || url.includes('palazzo') || url.includes('legging') || url.includes('cargo') || url.includes('chino')) {
        guessedCat = 'bottoms';
      } else if (url.includes('shoe') || url.includes('sneaker') || url.includes('jutti') || url.includes('chappal') || url.includes('heel') || url.includes('boot')) {
        guessedCat = 'shoes';
      } else if (url.includes('dress') || url.includes('anarkali') || url.includes('gown')) {
        guessedCat = 'dresses';
      } else if (url.includes('jacket') || url.includes('hoodie') || url.includes('coat') || url.includes('blazer') || url.includes('shrug')) {
        guessedCat = 'outerwear';
      }

      let guessedColor = '';
      const colorsList = ['navy', 'blue', 'pink', 'maroon', 'black', 'white', 'teal', 'yellow', 'mustard', 'cream', 'red', 'green', 'olive', 'brown', 'beige'];
      for (const c of colorsList) {
        if (url.includes(c)) { guessedColor = c; break; }
      }

      if (!resolvedBrand) {
        const indianBrands = ['biba', 'fabindia', 'manyavar', 'roadster', 'libas', 'global-desi', 'zara', 'h&m', 'levis', 'puma', 'nike', 'jockey', 'allen-solly', 'van-heusen', 'peter-england'];
        for (const b of indianBrands) {
          if (url.includes(b)) {
            resolvedBrand = b.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
            break;
          }
        }
      }

      if (!resolvedName) {
        const urlParts = rawUrl.split('/').filter(Boolean);
        const lastSlug = urlParts[urlParts.length - (urlParts[urlParts.length - 1].toLowerCase().startsWith('buy') ? 2 : 1)] || 'Product';
        resolvedName = lastSlug
          .replace(/[-_]/g, ' ')
          .replace(/\b\w/g, (l) => l.toUpperCase())
          .replace(/\d+/g, '')
          .trim();
      }

      // Apply resolved values to form
      setName(resolvedName || `${resolvedBrand || ''} ${guessedColor} ${guessedCat}`.trim());
      setDetails(matchingDetails());
      setCategory(guessedCat);
      setPrimaryColor(guessedColor);
      if (resolvedBrand) setBrand(resolvedBrand);
      setPrice(resolvedPrice);
      if (resolvedImageUrl) {
        setImageUri(resolvedImageUrl);
        setOriginalUri(resolvedImageUrl);
      }
      setAiConfidence(null);
      setUrlModalVisible(false);
      setProductUrlInput('');

      // Check duplicates
      const dup = checkDuplicate(guessedCat, guessedColor, resolvedName);
      if (dup) {
        Alert.alert(
          '⚠️ Closet Overlap Detected',
          `You already own "${dup.name}". Adding similar pieces reduces closet rotation!`,
          [{ text: 'Review details' }]
        );
      } else {
        Alert.alert(
          resolvedImageUrl ? '✅ Product Imported' : 'Suggested details',
          resolvedImageUrl
            ? `Product info and image imported. Review and save.`
            : 'Review the suggestions inferred from this product link.'
        );
      }
    } catch (e) {
      Alert.alert('Import Failed', 'Could not parse product URL. You can still enter details manually.');
    } finally {
      setIsFetchingUrl(false);
    }
  };


  // Image Processing & AI Recognition Sequence
  const handleImageCaptured = async (uri: string, fileName: string, isLabelScan = false) => {
    const version = ++recognitionVersion.current;
    setDetails(matchingDetails());
    setName(''); setPrimaryColor(''); setSubcategory(''); setMaterial(''); setBrand(''); setAiConfidence(null); setCategory('other');
    setImageUri(uri);
    setOriginalUri(uri);
    setCutoutUri(null);
    setUseCutout(true);
    setIsAnalyzing(true);
    setIsRemovingBg(true);

    try {
      // 1. Run Background Removal & Deep-Learning Visual Recognition
      const bgRes = await removeGarmentBackground(uri);
      if (version !== recognitionVersion.current) return;
      if (bgRes.isCutout) {
        setCutoutUri(bgRes.uri);
        setImageUri(bgRes.uri);
      }

      let detectedName = '';
      let detectedCat: Category = 'tops';
      let detectedColor = 'white';

      if (bgRes.recognition && !isLabelScan) {
        detectedCat = bgRes.recognition.category as Category;
        detectedColor = bgRes.recognition.primaryColor;
        detectedName = bgRes.recognition.name || generateSmartName(bgRes.recognition);

        setDetails(matchingDetails({ ...bgRes.recognition, secondary_colors: bgRes.recognition.secondaryColors }));
        setCategory(detectedCat);
        setSubcategory(bgRes.recognition.subcategory || '');
        setPrimaryColor(detectedColor);
        setName(detectedName);
        setFormality(bgRes.recognition.formality || 2);
        if (bgRes.recognition.material) {
          setMaterial(bgRes.recognition.material);
        }
        if (bgRes.recognition.brand) {
          setBrand(bgRes.recognition.brand);
        }
        setAiConfidence(bgRes.recognition.confidence);
      } else {
        // For label scans OR fallback: use recognizeClothingImage with isLabelScan flag
        const recognized = await recognizeClothingImage(uri, { originalFileName: fileName, isLabelScan });
        if (version !== recognitionVersion.current) return;
        if (recognized.category !== 'other' || recognized.primaryColor) {
          detectedCat = recognized.category;
          detectedColor = recognized.primaryColor;
          detectedName = recognized.name || generateSmartName(recognized);

          setDetails(matchingDetails({ ...recognized, secondary_colors: recognized.secondaryColors }));
          setCategory(detectedCat);
          setSubcategory(recognized.subcategory || '');
          setPrimaryColor(detectedColor);
          setFormality(recognized.formality || 2);
          setAiConfidence(recognized.confidence);
          if (recognized.material) {
            setMaterial(recognized.material);
          }
          if (recognized.brand) {
            setBrand(recognized.brand);
          }
          setName(detectedName);

          if (isLabelScan) {
            // Show care label summary to user
            Alert.alert(
              '🏷️ Label Scanned',
              [
                recognized.brand ? `Brand: ${recognized.brand}` : null,
                recognized.material ? `Material: ${recognized.material}` : null,
                `Category guess: ${recognized.category}`,
              ].filter(Boolean).join('\n') || 'Label scanned. Review and complete the form.',
              [{ text: 'Got it' }]
            );
          }
        }
      }

      // Check Duplicate (#14)
      if (detectedName && !isLabelScan) {
        const dup = checkDuplicate(detectedCat, detectedColor, detectedName);
        if (dup) {
          setTimeout(() => {
            Alert.alert(
              '⚠️ Closet Overlap Detected',
              `You already own "${dup.name}" (${dup.primary_color}). Consider if you really need another similar item!`,
              [
                { text: 'Keep & Edit', style: 'default' },
                { text: 'Cancel', style: 'cancel', onPress: () => router.back() },
              ]
            );
          }, 400);
        }
      }
    } catch (e) {
      console.warn('AI processing error:', e);
    } finally {
      if (version === recognitionVersion.current) {
        setIsAnalyzing(false);
        setIsRemovingBg(false);
      }
    }
  };

  const scanClothingTag = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Needed', 'Camera permission is required to scan tags.');
      return;
    }
    Alert.alert(
      '🏷️ Tag & Care Label Scanner',

      'Point your camera at the clothing label or barcode. Capture the label, then review the suggested garment details.',
      [
        {
          text: 'Snap Label Photo',
          onPress: async () => {
            const res = await ImagePicker.launchCameraAsync({ quality: 0.8 });
            if (!res.canceled && res.assets[0].uri) {
              handleImageCaptured(res.assets[0].uri, 'clothing_tag.jpg', true);
            }
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const toggleCutoutMode = (showCutout: boolean) => {
    setUseCutout(showCutout);
    if (showCutout && cutoutUri) {
      setImageUri(cutoutUri);
    } else if (originalUri) {
      setImageUri(originalUri);
    }
  };

  const executeSave = async () => {
    setSaving(true);
    try {
      await addItem({
        user_id: 'current',
        name: name.trim(),
        category,
        subcategory: subcategory.trim() || undefined,
        primary_color: primaryColor.trim().toLowerCase(),
        ...matchingAttributes(details),
        formality,
        brand: brand.trim() || undefined,
        size: size.trim() || undefined,
        material: material.trim() || undefined,
        purchase_price: price ? parseFloat(price) : undefined,
        favorite: false,
        archived: false,
        image_url: imageUri,
      });

      router.back();
    } catch (e) {
      Alert.alert('Save Failed', 'Unable to save piece. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (price.trim() && (!Number.isFinite(Number(price)) || Number(price) < 0)) {
      setMore(true);
      Alert.alert('Check purchase price', 'Enter a non-negative amount in rupees.');
      return;
    }
    if (!name.trim()) {
      Alert.alert('Required Field', 'Please enter a name for this clothing piece.');
      return;
    }

    const dup = checkDuplicate(category, primaryColor, name.trim());
    if (dup && !bypassDuplicateWarning) {
      Alert.alert(
        '⚠️ Closet Overlap Warning',
        `You already own a similar item: "${dup.name}" (${dup.primary_color}). Save this piece anyway?`,
        [
          { text: 'Review & Edit', style: 'cancel' },
          {
            text: 'Yes, Save Piece',
            onPress: () => {
              setBypassDuplicateWarning(true);
              executeSave();
            },
          },
        ]
      );
      return;
    }

    await executeSave();
  };

  return (
    <View style={styles.container}>
      <BotanicalBackdrop />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
      {/* Image Upload Area */}
      <View style={styles.imageSection}>
        {imageUri ? (
          <View>
            <View style={[styles.imageContainer, useCutout && cutoutUri ? styles.studioCanvas : null]}>
              <Image
                source={{ uri: imageUri }}
                style={styles.previewImage}
                resizeMode={useCutout && cutoutUri ? 'contain' : 'cover'}
              />

              {/* Status pill during edge segmentation */}
              {isRemovingBg && (
                <View style={styles.segmentingPill}>
                  <ActivityIndicator size="small" color={colors.white} />
                  <Text style={styles.segmentingPillText}>Isolating garment edges...</Text>
                </View>
              )}

              <TouchableOpacity
                onPress={() => {
                  recognitionVersion.current++;
                  setIsAnalyzing(false); setIsRemovingBg(false);
                  setImageUri(null);
                  setOriginalUri(null);
                  setCutoutUri(null);
                  setAiConfidence(null);
                }}
                style={styles.reselectBtn}
              >
                <Text style={styles.reselectText}>Change Photo</Text>
              </TouchableOpacity>
            </View>

            {cutoutUri && originalUri && <View style={{flexDirection:'row',gap:8}}>
              {[{uri:originalUri,label:'Original',cut:false},{uri:cutoutUri,label:'Cutout',cut:true}].map(option=>
                <TouchableOpacity key={option.label} style={{flex:1}} onPress={()=>toggleCutoutMode(option.cut)}>
                  <Image source={{uri:option.uri}} resizeMode="contain" style={{width:'100%',height:100}}/>
                  <Text>{option.label}{useCutout===option.cut?' · Selected':''}</Text>
                </TouchableOpacity>)}</View>}

          </View>
        ) : (
          <View style={styles.pickerBox}>
            <Text style={styles.pickerPrompt}>Photograph, import from web, or upload</Text>
            <View style={styles.pickerActions}>
              <TouchableOpacity onPress={takePhoto} style={styles.actionBtn}>
                <Camera size={18} color={colors.forestGreen} />
                <Text style={styles.actionLabel}>Camera</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={pickImage} style={styles.actionBtn}>
                <ImageIcon size={18} color={colors.forestGreen} />
                <Text style={styles.actionLabel}>Gallery</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setUrlModalVisible(true)} style={styles.actionBtn}>
                <LinkIcon size={18} color={colors.forestGreen} />
                <Text style={styles.actionLabel}>From URL</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={scanClothingTag} style={styles.actionBtn}>
                <QrCode size={18} color={colors.forestGreen} />
                <Text style={styles.actionLabel}>Scan Tag</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* AI Visual Recognition Feedback */}
      {isAnalyzing ? (
        <View style={styles.analyzingCard}>
          <ActivityIndicator size="small" color={colors.forestGreen} />
          <Text style={styles.analyzingText}>AI analyzing garment cut, color & category...</Text>
        </View>
      ) : aiConfidence !== null ? (
        <View style={styles.aiBadgeCard}>
          <Sparkles size={16} color={colors.forestGreen} />
          <Text style={styles.aiBadgeText}>
            Suggested garment details are ready. Review them before saving.
          </Text>
        </View>
      ) : null}

      {/* Attributes Form */}
      <View style={styles.formSection}>
        <View style={styles.nameLabelRow}>
          <Text style={styles.fieldLabel}>Piece Name *</Text>
          <TouchableOpacity
            onPress={() => {
              const regenerated = generateSmartName({
                brand: brand || undefined,
                primaryColor: primaryColor || 'item',
                category: category || 'clothing',
                subcategory: subcategory || undefined,
              });
              setName(regenerated);
            }}
            style={styles.magicNameBtn}
            activeOpacity={0.7}
          >
            <Sparkles size={13} color={colors.forestGreen} />
            <Text style={styles.magicNameText}>Auto-Name</Text>
          </TouchableOpacity>
        </View>
        <Input
          placeholder="e.g. Biba Maroon Floral Cotton Kurti"
          value={name}
          onChangeText={setName}
          containerStyle={{ marginBottom: 14 }}
        />

        {/* Category Pill Selection */}
        <Text style={styles.fieldLabel}>Category *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.value}
              onPress={() => setCategory(cat.value)}
              style={[styles.categoryPill, category === cat.value && styles.activeCatPill]}
            >
              <Text
                style={[styles.categoryPillText, category === cat.value && styles.activeCatPillText]}
              >
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {!!imageUri && !isAnalyzing && (!primaryColor || (aiConfidence!==null && aiConfidence<0.7)) &&
          <Text style={styles.fieldLabel}>What color is this in daylight?</Text>}
        <Input label="Primary color" placeholder="e.g. Navy" value={primaryColor} onChangeText={setPrimaryColor} />
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 6}}>
          {[subcategory, details.pattern, details.style, material].filter(Boolean).map((tag, index) =>
            <TouchableOpacity key={index} style={styles.categoryPill} accessibilityLabel={`Edit ${tag}`} onPress={() => setMore(true)}>
              <Text style={styles.categoryPillText}>{tag}</Text>
            </TouchableOpacity>)}
        </View>
        <TouchableOpacity accessibilityRole="button" accessibilityState={{expanded: more}} onPress={() => setMore(!more)} style={{paddingVertical: 14}}>
          <Text style={styles.fieldLabel}>{more ? 'Hide details −' : 'More details +'}</Text>
        </TouchableOpacity>
        {more && <>
        <Input label="Garment type" placeholder="e.g. Oxford shirt" value={subcategory} onChangeText={setSubcategory} />
        <MatchingFields value={details} onChange={setDetails} />
        <View style={styles.twoColumn}>
          <Input
            label="Brand (Optional)"
            placeholder="e.g. Arket, Zara"
            value={brand}
            onChangeText={setBrand}
            containerStyle={{ flex: 1 }}
          />
          <Input
            label="Size"
            placeholder="e.g. M / 32"
            value={size}
            onChangeText={setSize}
            containerStyle={{ flex: 1 }}
          />
        </View>

        <View style={styles.twoColumn}>
          <Input
            label="Purchase price (₹)"
            placeholder="e.g. 1499"
            value={price}
            onChangeText={setPrice}
            keyboardType="numeric"
            containerStyle={{ flex: 1 }}
          />
          <Input
            label="Material"
            placeholder="e.g. Cotton"
            value={material}
            onChangeText={setMaterial}
            containerStyle={{ flex: 1 }}
          />
        </View>

        {/* Formality Selector */}
        <Text style={styles.fieldLabel}>Formality Level (1 = Casual, 5 = Formal)</Text>
        <View style={styles.formalityRow}>
          {[1, 2, 3, 4, 5].map((lvl) => (
            <TouchableOpacity
              key={lvl}
              onPress={() => setFormality(lvl)}
              style={[styles.formalityBtn, formality === lvl && styles.activeFormalityBtn]}
            >
              <Text style={[styles.formalityText, formality === lvl && styles.activeFormalityText]}>
                {lvl}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        </>}
        <Button
          title="Save garment"
          onPress={handleSave}
          loading={saving}
          disabled={isAnalyzing || isFetchingUrl}
          size="lg"
          style={styles.saveBtn}
        />
      </View>

      {/* Import from URL Modal (#19) */}
      <Modal visible={urlModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Import from Shopping URL</Text>
              <TouchableOpacity onPress={() => setUrlModalVisible(false)}>
                <X size={20} color={colors.charcoal} />
              </TouchableOpacity>
            </View>
            <View style={{ padding: 18, gap: 14 }}>
              <Text style={{ fontSize: 12, color: colors.textSecondary, lineHeight: 18 }}>
                Paste any product link from Myntra, Ajio, Meesho, Flipkart, or Zara. AI will extract the garment details.
              </Text>
              <Input
                label="Product Web Address"
                placeholder="https://www.myntra.com/..."
                value={productUrlInput}
                onChangeText={setProductUrlInput}
                autoCapitalize="none"
              />
              <Button
                title={isFetchingUrl ? 'Extracting Garment Info...' : 'Suggest from link'}
                onPress={handleFetchUrl}
                disabled={isFetchingUrl}
                variant="primary"
                size="md"
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.warmIvory,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  imageSection: {
    marginBottom: 20,
  },
  imageContainer: {
    width: '100%',
    height: 280,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: colors.lightGrey,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  studioCanvas: {
    backgroundColor: '#F4EFE6',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  segmentingPill: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(38, 51, 47, 0.88)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  segmentingPillText: {
    color: colors.white,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
  },
  cutoutSwitcher: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
    justifyContent: 'center',
  },
  cutoutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.cardSecondary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cutoutPillActive: {
    backgroundColor: colors.forestGreen,
    borderColor: colors.forestGreen,
  },
  cutoutPillText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.forestGreen,
  },
  cutoutPillTextActive: {
    color: colors.white,
  },
  reselectBtn: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(23, 25, 24, 0.8)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  reselectText: {
    color: colors.white,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
  },
  pickerBox: {
    minHeight: 170,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  pickerPrompt: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginBottom: 14,
    textAlign: 'center',
  },
  pickerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    width: '100%',
  },
  actionBtn: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.softBeige,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
  },
  actionLabel: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.forestGreen,
  },
  analyzingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.softBeige,
    padding: 14,
    borderRadius: 12,
    marginBottom: 20,
  },
  analyzingText: {
    fontSize: typography.sizes.sm,
    color: colors.forestGreen,
    fontWeight: typography.weights.medium,
  },
  aiBadgeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.softBeige,
    padding: 12,
    borderRadius: 12,
    marginBottom: 20,
  },
  aiBadgeText: {
    fontSize: typography.sizes.xs,
    color: colors.forestGreen,
    fontWeight: typography.weights.medium,
    flex: 1,
  },
  formSection: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  fieldLabel: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.charcoal,
    marginBottom: 8,
  },
  categoryScroll: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  categoryPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: colors.cardSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 8,
  },
  activeCatPill: {
    backgroundColor: colors.forestGreen,
    borderColor: colors.forestGreen,
  },
  categoryPillText: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    fontWeight: typography.weights.medium,
  },
  activeCatPillText: {
    color: colors.white,
    fontWeight: typography.weights.semibold,
  },
  twoColumn: {
    flexDirection: 'row',
    gap: 12,
  },
  formalityRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  formalityBtn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cardSecondary,
  },
  activeFormalityBtn: {
    backgroundColor: colors.forestGreen,
    borderColor: colors.forestGreen,
  },
  formalityText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    fontWeight: typography.weights.bold,
  },
  activeFormalityText: {
    color: colors.white,
  },
  saveBtn: {
    width: '100%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.charcoal,
  },
  nameLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  magicNameBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EBF2EE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  magicNameText: {
    fontSize: 11,
    color: colors.forestGreen,
    fontWeight: '600',
  },
});
