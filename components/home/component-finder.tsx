import { applications, categories, interfaces, voltages } from "@/lib/data/catalog";
import { storeProducts } from "@/lib/backend";
import { FinderForm, type FinderField, type FinderRow } from "./finder-form";

const fields: FinderField[] = [
  { name: "category", label: "Select Category", options: categories.map((c) => [c.slug, c.name]) },
  { name: "voltage", label: "Voltage / Rating", options: voltages.map((v) => [v, v]) },
  { name: "interface", label: "Interface / Protocol", options: interfaces.map((v) => [v, v]) },
  { name: "application", label: "Application", options: applications.map((v) => [v, v]) },
];

// Compact index so the client can count matches live without shipping the catalog.
export async function ComponentFinder() {
  const index: FinderRow[] = (await storeProducts()).map((p) => [p.category, p.voltage ? [p.voltage] : [], p.interfaces ?? [], p.applications]);
  return (
    <section data-ruler-avoid aria-labelledby="finder-title" className="relative bg-accent-yellow text-tile-navy">
      <FinderForm fields={fields} index={index} />
    </section>
  );
}
