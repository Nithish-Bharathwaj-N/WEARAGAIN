import React from 'react';
import { Input } from '../ui/Input';

export interface MatchingDetails {
  pattern: string;
  style: string;
  season: string;
  secondaryColors: string;
}

export function matchingDetails(item?: {
  pattern?: string; style?: string[]; season?: string[]; secondary_colors?: string[];
}): MatchingDetails {
  return {
    pattern: item?.pattern ?? '', style: item?.style?.join(', ') ?? '',
    season: item?.season?.join(', ') ?? '', secondaryColors: item?.secondary_colors?.join(', ') ?? '',
  };
}

export function matchingAttributes(details: MatchingDetails) {
  const tags = (value: string) => [...new Set(value.toLowerCase().split(',').map(v => v.trim()).filter(Boolean))];
  return {
    pattern: details.pattern.trim().toLowerCase(), style: tags(details.style),
    season: tags(details.season), secondary_colors: tags(details.secondaryColors),
  };
}

export function MatchingFields({ value, onChange }: {
  value: MatchingDetails; onChange: (value: MatchingDetails) => void;
}) {
  const fields = [
    ['pattern', 'Pattern', 'Striped, floral, solid…'],
    ['style', 'Style tags', 'Office, minimal…'],
    ['secondaryColors', 'Accent colors', 'Navy, cream…'],
    ['season', 'Seasons', 'Summer, winter…'],
  ] as const;
  return <>{fields.map(([key, label, placeholder]) => (
    <Input key={key} label={label} placeholder={placeholder} value={value[key]}
      onChangeText={text => onChange({ ...value, [key]: text })} />
  ))}</>;
}
