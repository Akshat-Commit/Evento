/** A problem reported by the server, announced to screen readers as soon as it appears. */
export default function FormError({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-md bg-danger-soft px-md py-sm text-label text-danger">
      {message}
    </p>
  )
}
