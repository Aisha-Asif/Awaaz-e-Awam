// Ur: the Urdu half of a bilingual button or link label, e.g. <>Open <Ur>کھولیں</Ur></>.
// Most users read Urdu (if they read at all), so every action shows its Urdu name next to the English one.
// The line height is enough for Nastaliq without making the button taller.
export function Ur({ children, sep = true }: { children: string; sep?: boolean }) {
  return (
    <>
      {sep && (
        <span className="opacity-50" aria-hidden="true">
          ·
        </span>
      )}
      <span className="font-urdu font-normal leading-[1.9]" lang="ur" dir="rtl">
        {children}
      </span>
    </>
  );
}
