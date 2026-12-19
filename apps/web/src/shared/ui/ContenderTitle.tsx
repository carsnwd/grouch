export function ContenderTitle({
  title,
  person,
}: {
  title: string;
  person?: string;
}) {
  return person ? (
    <>
      <div className="c-name">{person}</div>
      <div className="c-sub">{title}</div>
    </>
  ) : (
    <div className="c-name">{title}</div>
  );
}
