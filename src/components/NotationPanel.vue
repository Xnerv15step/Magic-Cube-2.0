<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { moves, explanations } from '../data/notationData'
defineProps<{ open: boolean }>()
</script>
<template>
  <aside id="notation-panel" class="move-notation-table" :class="{ open }">
    <h2 class="notation-title">魔方轉動代號</h2>
    <p>以正對該面時的視角判斷順、逆時針。</p>
    <RouterLink to="/guide">完整學習指南</RouterLink>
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
  </aside>
</template>
