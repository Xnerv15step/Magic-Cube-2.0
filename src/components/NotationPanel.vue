<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from './AppIcon.vue'
import { moves, explanations } from '../data/notationData'

const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement | null>(null)
onMounted(() => dialog.value?.showModal())
</script>

<template>
  <dialog
    id="notation-panel"
    ref="dialog"
    class="move-notation-table"
    aria-labelledby="notation-title"
    @close="emit('close')"
  >
    <header class="dialog-header">
      <h2 id="notation-title">魔方轉動代號</h2>
      <button
        class="icon-button"
        type="button"
        aria-label="關閉轉法說明"
        autofocus
        @click="dialog?.close()"
      >
        <AppIcon name="close" :size="22" />
      </button>
    </header>
    <div class="notation-body">
      <p>以正對該面時的視角判斷順、逆時針。</p>
      <RouterLink to="/guide" @click="dialog?.close()">完整學習指南</RouterLink>
      <table class="notation-table">
        <thead>
          <tr>
            <th scope="col">代號</th>
            <th scope="col">描述</th>
            <th scope="col">備註</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="move in moves" :key="move.code">
            <td class="td-code">{{ move.code }}</td>
            <td>{{ move.desc }}</td>
            <td class="td-note">{{ move.note }}</td>
          </tr>
        </tbody>
      </table>
      <section>
        <h3 class="explanation-title">說明</h3>
        <ul class="explanation-list">
          <li v-for="item in explanations" :key="item.symbol">
            <strong>{{ item.symbol }}</strong>：{{ item.desc }}
          </li>
        </ul>
      </section>
    </div>
  </dialog>
</template>
