/** Shared introduction label for chapters 01–08. */
export default function ChapterLabel({
  number,
  question,
}: {
  number: string;
  question: string;
}) {
  return (
    <div className="chapter-label">
      <span>{number}</span>
      <span className="eyebrow">{question}</span>
    </div>
  );
}
