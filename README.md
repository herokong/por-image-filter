# POR Image Filter

POR is a browser-based photo editor built with vanilla JavaScript, CSS and the Canvas API. Open index.html directly in Chromium or Firefox. No build step or server is required. Photos stay in the browser.

## Try it

1. Use the generated mountain sample or drop in a photo up to 32 megapixels.
2. Pick one of 15 filter previews and fine-tune the eight sliders.
3. Use Compare to toggle the original. Undo and redo work with Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z.
4. Export the edited image as JPEG, PNG or WebP. Zoom only changes the preview.

## How it works

The original image stays intact. A second canvas caches the selected PixelsJS effect. Slider changes redraw that layer using Canvas 2D filters on the next animation frame. History stores up to 80 sets of settings instead of full image copies. Noise effects can vary when reapplied.

The sample photo is embedded as a JPEG in sample.js so the canvas can be exported even when opened from disk. The app requires browser support for CanvasRenderingContext2D.filter.

## Credits

[Hero Kong](https://www.linkedin.com/in/hero-kong-439811196) · [PixelsJS 0.8.1 by Silvia O'Dwyer](https://github.com/silvia-odwyer/pixels.js) is included unmodified under the [Apache 2.0 license](vendor/LICENSE.md).
