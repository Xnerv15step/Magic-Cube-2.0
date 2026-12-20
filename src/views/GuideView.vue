<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { moves } from '../data/notationData'
import OfflinePanel from '../components/OfflinePanel.vue'

const steps = [
  {
    name: 'Cross（十字）',
    style: 'cross',
    goal: '完成底面四個十字邊塊，讓側面顏色也對齊各面的中心塊。',
    practice: '先找中心塊作為參考，逐一找出四個邊塊；不要只看底面十字是否同色。',
  },
  {
    name: 'F2L（前兩層）',
    style: 'f2l',
    goal: '配對角塊和邊塊，再放入相對應的四個位置，完成前兩層。',
    practice: '先理解配對與插入方式，再用案例圖練習辨識；已有完成的位置不要被破壞。',
    route: '/f2l',
    link: '查看 F2L 公式',
  },
  {
    name: 'OLL（頂層定向）',
    style: 'oll',
    goal: '在前兩層完成後，讓頂層的角塊與邊塊朝向一致。',
    practice: '從上方觀察圖案，對照案例持方方向。這一步不要求側面的頂層顏色已對齊。',
    route: '/oll',
    link: '查看 OLL 公式',
  },
  {
    name: 'PLL（頂層排列）',
    style: 'pll',
    goal: '保留頂面方向，將頂層的角塊與邊塊移到正確位置。',
    practice: '觀察側面排列與相對關係；最後如有需要，再調整頂層使各面對齊。',
    route: '/pll',
    link: '查看 PLL 公式',
  },
]
const query = ref('')
const assetTermsUrl = import.meta.env.BASE_URL + 'ASSET-TERMS.txt'
const softwareLicenseUrl = import.meta.env.BASE_URL + 'LICENSE.txt'
const noticesUrl = import.meta.env.BASE_URL + 'THIRD_PARTY_NOTICES.txt'
const filteredMoves = computed(() => {
  const value = query.value.trim().replace(/[’′]/g, "'").toLowerCase()
  return moves.filter((move) =>
    [move.code, move.desc, move.note].some((text) => text.toLowerCase().includes(value)),
  )
})
</script>

<template>
  <div class="guide-page">
    <header class="page-heading">
      <div>
        <h1>CFOP 學習指南</h1>
        <p>還原流程、轉動記號與離線使用</p>
      </div>
      <RouterLink class="small-button primary-button" to="/training">開始公式訓練</RouterLink>
    </header>
    <section class="guide-section">
      <h2>還原流程</h2>
      <p>CFOP 是 3×3 魔術方塊的四階段還原方法。依序完成每一步，再進入下一階段。</p>
      <ol class="guide-steps">
        <li v-for="step in steps" :key="step.name" :class="'category-' + step.style">
          <h3>{{ step.name }}</h3>
          <p>{{ step.goal }}</p>
          <p>{{ step.practice }}</p>
          <RouterLink v-if="step.route" :to="step.route">{{ step.link }}</RouterLink>
        </li>
      </ol>
      <p class="guide-feedback">
        本站提供 F2L、OLL、PLL 案例庫；Cross 為概念說明，不提供自動解算。
      </p>
    </section>
    <section class="guide-section" aria-labelledby="notation-guide-title">
      <h2 id="notation-guide-title">如何閱讀公式</h2>
      <p>F、B、R、L、U、D 分別代表前、後、右、左、上、下六個面。公式由左至右依序執行。</p>
      <ul>
        <li>以正對指定面時的視角判斷方向：單一字母順時針 90°、加撇號逆時針 90°、加 2 轉 180°。</li>
        <li>寬層轉動：Rw 同時轉右側兩層；常見公式的小寫 r、u、f 等也表示對應的雙層轉動。</li>
        <li>中間層：M 方向跟 L 相同、E 跟 D 相同、S 跟 F 相同。</li>
        <li>整顆換面：x 跟 R 同方向、y 跟 U 同方向、z 跟 F 同方向；不是只轉動單層。</li>
      </ul>
      <p>記號範例：<code dir="ltr">R U R' U'</code>。右面順轉、上面順轉、右面逆轉、上面逆轉。</p>
      <p>
        <a
          href="https://www.worldcubeassociation.org/regulations/#article-12-notation"
          target="_blank"
          rel="noopener noreferrer"
          >WCA 轉動記號規則</a
        >
        （需連線）
      </p>
      <label for="notation-search">查詢轉動代號</label>
      <input id="notation-search" v-model="query" type="search" placeholder="例如：Rw、頂層" />
      <p class="result-count" aria-live="polite">{{ filteredMoves.length }} 個結果</p>
      <table class="notation-table guide-notation">
        <thead>
          <tr>
            <th scope="col">代號</th>
            <th scope="col">轉動方式</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="move in filteredMoves" :key="move.code">
            <td class="td-code">{{ move.code }}</td>
            <td>{{ move.desc }}</td>
          </tr>
        </tbody>
      </table>
      <p v-if="!filteredMoves.length">查無符合的外層或雙層記號。</p>
    </section>
    <section class="guide-section" aria-labelledby="license-title">
      <h2 id="license-title">授權與素材來源</h2>
      <p>Magic Cube 免費提供魔方練習，專案自身程式碼採非商業授權。</p>
      <p>
        F2L、OLL、PLL 教學圖片改編自
        <a href="https://1hrbld.tw/downloads/" target="_blank" rel="noopener noreferrer"
          >一小時學盲解</a
        >
        的公開教學素材。素材可免費使用及修改，但不得冒稱作者、轉售或誤示原作者背書。本站不代表原作者推薦或贊助。
      </p>
      <ul>
        <li>
          <a :href="assetTermsUrl" target="_blank" rel="noopener noreferrer">教學素材使用規範</a>
        </li>
        <li>
          <a :href="softwareLicenseUrl" target="_blank" rel="noopener noreferrer"
            >程式碼授權（PolyForm Noncommercial）</a
          >
        </li>
        <li><a :href="noticesUrl" target="_blank" rel="noopener noreferrer">第三方套件授權</a></li>
      </ul>
    </section>
    <OfflinePanel />
  </div>
</template>
