// Registers the happy-dom globals in a preload of its own, listed before
// bunfig.preload.ts in bunfig.toml. ESM imports are hoisted, so a register()
// call inside bunfig.preload.ts would run after that file's imports.
import { GlobalRegistrator } from '@happy-dom/global-registrator';

// A real base URL matters since paraglide 2.x: localizeHref() resolves
// against window.location.href, and `new URL(path, 'about:blank')` throws.
GlobalRegistrator.register({ url: 'http://localhost/' });
