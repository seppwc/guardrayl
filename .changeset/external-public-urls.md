---
"@guardrayl/core": patch
"@guardrayl/compiler": patch
---

Allow templates to use URLs of other sites that contain `/public/`, such as `https://cdn.example.com/public/logo.png`. `guardrayl check` reported them as missing files, and pages failed to render if they had an interpolation.
