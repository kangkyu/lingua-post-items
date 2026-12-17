import React from 'react';
import { Select } from '@/components/ui/select';

const LanguageSelect = ({ languages, value, onChange }) => (
  <Select
    aria-label="Target language"
    value={value}
    onChange={(e) => onChange(e.target.value)}
    className="h-9 w-auto py-1"
  >
    <option value="">Any language</option>
    {[...new Set([...languages, ...(value ? [value] : [])])].map((code) => (
      <option key={code} value={code}>Into {code}</option>
    ))}
  </Select>
);

export default LanguageSelect;
