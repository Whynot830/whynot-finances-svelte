<script lang="ts">
  import { asset } from '$app/paths';
</script>

<div class="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
  <div class="bg-silk-fallback absolute inset-0"></div>
  <img
    src={asset('/liquid.webp')}
    alt=""
    decoding="async"
    class="absolute inset-0 size-full object-cover"
  />
  <div class="absolute inset-0 bg-background/60"></div>
  <!-- <div
    class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,oklch(0_0_0/0.06)_100%)] dark:bg-[radial-gradient(ellipse_at_center,transparent_15%,oklch(0_0_0/0.32)_100%)]"
  ></div> -->
</div>
