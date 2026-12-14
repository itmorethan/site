export const MAX_RESUME_BYTES = 5 * 1024 * 1024
export const ALLOWED_RESUME_EXTENSIONS = /\.(pdf|png|jpe?g|docx)$/i

export function validateResumeFile(file: File): string | null {
  if (file.size > MAX_RESUME_BYTES) return 'Размер файла не должен превышать 5 МБ'
  if (!ALLOWED_RESUME_EXTENSIONS.test(file.name)) return 'Поддерживаются форматы PDF, PNG, JPG, DOCX'
  return null
}

export function fileExtension(filename: string): string {
  const ext = filename.split('.').pop()?.toUpperCase() ?? 'FILE'
  return ext.length <= 5 ? ext : 'FILE'
}
