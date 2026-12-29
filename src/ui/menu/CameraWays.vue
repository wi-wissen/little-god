<script>
import { BACK, CAMERA, PACES, setBack, setPace, settings } from '../settings.js';

/** How fast the camera moves, turns and zooms, and which way round: the same for mouse and fingers. */
export default {
  name: 'CameraWays',
  data: () => ({ settings, paces: PACES, camera: CAMERA, back: BACK }),
  methods: { setBack, setPace },
};
</script>

<template>
  <details class="keys camera" data-test="camera">
    <summary>{{ $t('menu.camera') }}</summary>
    <div class="camera-ways">
      <p class="note">{{ $t('menu.camera.text') }}</p>
      <label v-for="k in camera" :key="k" class="volume"><b>{{ $t(`menu.camera.${k}`) }}</b><output class="num">{{ settings.camera[k] }} %</output><input type="range" :min="paces.min" :max="paces.max" :step="paces.step" :value="settings.camera[k]" :aria-valuetext="`${settings.camera[k]} %`" :data-test="`camera-${k}`" @input="setPace(k, $event.target.value)"></label>
      <label v-for="k in back" :key="k" class="switch"><input type="checkbox" role="switch" :checked="settings.camera[k]" :data-test="`camera-${k}`" @change="setBack(k, $event.target.checked)"><span><b>{{ $t(`menu.camera.${k}`) }}</b><small v-if="k === 'backMove'">{{ $t('menu.camera.backMove.text') }}</small></span></label>
    </div>
  </details>
</template>
