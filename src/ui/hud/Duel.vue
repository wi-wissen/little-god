<script>
import { MOVES } from '../../sim/data/duel.js';
import Icon from '../art/Icon.vue';
import { capText } from '../capText.js';
import Portrait from '../art/Portrait.vue';

/** The own creature fights another one: how both are doing, and the next move. */
export default {
  name: 'Duel',
  components: { Icon, Portrait },
  props: { engine: { type: Object, required: true }, duel: { type: Object, required: true } },
  emits: ['close', 'go'],
  data: () => ({ moves: MOVES }),
  methods: { capText },
};
</script>

<template>
  <section class="duel panel" data-test="duel" :aria-label="$t('ui.duel')">
    <div v-for="(f, i) in [duel.own, duel.foe]" :key="i" class="fighter" :class="{ foe: i }">
      <Portrait :who="f.species" />
      <div><b>{{ f.name || $t(`species.${f.species}`) }}</b>
        <span class="bar hp" role="meter" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="f.hp" :aria-label="$t('ui.duel.hp')"><i :style="{ width: `${f.hp}%` }" /></span>
        <span class="bar" role="meter" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="f.stamina" :aria-label="$t('ui.duel.stamina')"><i :style="{ width: `${f.stamina}%` }" /></span></div>
    </div>
    <p class="duel-next" :class="{ quiet: !duel.next }" data-test="duel-next"><template v-if="duel.next"><Icon :name="duel.next === 'rest' ? 'clock' : `d_${duel.next}`" />{{ $t(`duel.next.${duel.next}`) }}</template></p>
    <div class="moves">
      <button v-for="(m, i) in moves" :key="m" :aria-disabled="!duel.moves[m]" :class="{ answer: duel.answer === m }" :data-test="`move-${m}`" @click="engine.tools.duelMove(m)"><Icon :name="`d_${m}`" /><span>{{ $t(`duel.${m}`) }}</span><kbd>{{ capText(`duel${i + 1}`) }}</kbd></button>
    </div>
    <button class="square plain duel-close" data-test="duel-close" :aria-label="$t('ui.close')" @click="$emit('close')"><Icon name="down" /></button>
  </section>
</template>
