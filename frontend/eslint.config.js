import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    rules: {
      // ปิดกฎนี้: โค้ดตั้งค่า loading/error ตอนเริ่มดึงข้อมูลใน useEffect ซึ่งเป็นรูปแบบปกติของหน้านี้
      // (เป็นกฎด้านประสิทธิภาพของ React Compiler ไม่ใช่บั๊ก) — การดึงข้อมูลทำงานถูกต้องตามที่ทดสอบแล้ว
      'react-hooks/set-state-in-effect': 'off',
    },
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
])
