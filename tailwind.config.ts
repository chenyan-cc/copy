import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './连接器/**/*.{js,ts,jsx,tsx,mdx}',
    './压缩tab/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      keyframes: {
        fadeSlide: {
          '0%, 16.66%': { opacity: '1', transform: 'translateY(0)' },
          '20%, 100%': { opacity: '0', transform: 'translateY(-10px)' },
        },
      },
      animation: {
        fadeSlide: 'fadeSlide 18s infinite',
      },
    },
  },
  plugins: [],
}

export default config
