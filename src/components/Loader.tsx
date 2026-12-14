interface LoaderProps {
  label: string;
}

export function Loader({ label }: LoaderProps) {
  return (
    <output className="loader">
      <span className="loader__spinner" aria-hidden="true" />
      <span>{label}</span>
    </output>
  );
}
