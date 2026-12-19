/** Clipboard API 可能因權限或瀏覽器環境而失敗，須等待結果才回報成功。 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard) return false
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
