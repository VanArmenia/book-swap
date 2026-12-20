// City text box that suggests cities other members already use, so spellings stay consistent
export default function CityInput({ cities, defaultValue, placeholder }: { cities: string[]; defaultValue?: string; placeholder?: string }) {
  return (
    <>
      <input name="city" list="known-cities" defaultValue={defaultValue} placeholder={placeholder} maxLength={200} autoComplete="address-level2" required />
      <datalist id="known-cities">{cities.map((c) => <option key={c} value={c} />)}</datalist>
    </>
  );
}
