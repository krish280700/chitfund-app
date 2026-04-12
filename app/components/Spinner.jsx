'use client';

export default function Spinner() {
  return (
    <div className="flex items-center justify-center w-full py-12">
      <div className="w-8 h-8 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin" />
    </div>
  );
}
