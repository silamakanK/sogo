export function FormError({ message }: { message?: string | null }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-xl bg-brand/10 px-4 py-3 text-[15px] font-medium text-brand">
      {message}
    </p>
  )
}
