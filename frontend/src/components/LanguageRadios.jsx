import React from 'react';

/** Pick one language code. A value that is not on the list is added to it. */
const LanguageRadios = ({ legend, name, languages, value, onChange, required, disabled }) => {
  const options = value && !languages.includes(value) ? [...languages, value] : languages;

  return (
    <fieldset disabled={disabled} className="flex flex-wrap items-center gap-x-5 gap-y-2 text-slate-700 disabled:opacity-60">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      {options.map((code) => (
        <label key={code} className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name={name}
            value={code}
            checked={value === code}
            onChange={() => onChange(code)}
            required={required}
            className="w-4 h-4 accent-teal-700"
          />
          {code}
        </label>
      ))}
    </fieldset>
  );
};

export default LanguageRadios;
