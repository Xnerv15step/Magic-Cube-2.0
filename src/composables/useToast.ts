import { inject, onUnmounted, provide, ref, type InjectionKey, type Ref } from 'vue'
import { copyText } from '../utils/clipboard'

interface Toast {
  message: string
  copyValue?: string
}
interface ToastController {
  toast: Ref<Toast | null>
  show: (message: string, copyValue?: string) => void
  copy: (value: string, successMessage: string) => Promise<void>
  dismiss: () => void
}
const key: InjectionKey<ToastController> = Symbol('toast')

/** 全站共用單一提示，連續操作時只保留最新訊息。 */
export function provideToast(): ToastController {
  const toast = ref<Toast | null>(null)
  let timeout: ReturnType<typeof setTimeout> | undefined
  function dismiss() {
    clearTimeout(timeout)
    toast.value = null
  }
  function show(message: string, copyValue?: string) {
    clearTimeout(timeout)
    toast.value = { message, copyValue }
    timeout = setTimeout(dismiss, 2300)
  }
  async function copy(value: string, successMessage: string) {
    const success = await copyText(value)
    show(success ? successMessage : '複製失敗，請選取文字手動複製。', success ? value : undefined)
  }
  const controller = { toast, show, copy, dismiss }
  provide(key, controller)
  onUnmounted(dismiss)
  return controller
}

export function useToast(): ToastController {
  const controller = inject(key)
  if (!controller) throw new Error('Toast 尚未初始化')
  return controller
}
