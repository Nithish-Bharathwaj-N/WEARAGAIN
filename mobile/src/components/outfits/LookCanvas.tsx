import React from 'react';
import {Image,TouchableOpacity,View} from 'react-native';
import type {ClothingItem} from '../../types/database';
import {getClothingImageSource} from '../../lib/clothing-images';

export function LookCanvas({pieces,height,onPiece}:{pieces:ClothingItem[];height:number;onPiece?:(piece:ClothingItem)=>void}){
 const main=pieces.filter(p=>['tops','bottoms','dresses','shoes'].includes(p.category));
 const side=pieces.filter(p=>!main.includes(p));
 const priority=(p:ClothingItem)=>({tops:0,dresses:0,bottoms:1,shoes:2}[p.category as 'tops']??3);
 const column=(list:ClothingItem[],flex:number)=><View style={{flex,gap:3}}>
 {list.map(p=>{const style={flex:p.category==='shoes'?0.65:p.category==='dresses'?2:1,minHeight:0};
 const photo=<Image source={getClothingImageSource(p)} accessibilityLabel={p.name} resizeMode="contain" style={{width:'100%',height:'100%'}}/>;
 return onPiece?<TouchableOpacity key={p.id} accessibilityRole="button" accessibilityLabel={p.name} onPress={()=>onPiece(p)} style={style}>{photo}</TouchableOpacity>:<View key={p.id} style={style}>{photo}</View>})}</View>;
 return <View style={{height,backgroundColor:'#F0F0E9',borderRadius:16,overflow:'hidden',padding:height>180?10:4,flexDirection:'row',gap:4}}>
 {main.length>0&&column(main.sort((a,b)=>priority(a)-priority(b)),2)}{side.length>0&&column(side,1)}</View>;
}
