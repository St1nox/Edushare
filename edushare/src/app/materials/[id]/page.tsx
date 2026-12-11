import MaterialClient from './MaterialClient';

export function generateStaticParams() {
  const ids = Array.from({ length: 30 }, (_, i) => [
    { id: `m${i + 1}` },
    { id: `m-${i + 1}` },
    { id: `${i + 1}` },
  ]).flat();
  return ids;
}

export default function MaterialPage() {
  return <MaterialClient />;
}
