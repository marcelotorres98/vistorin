import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

/**
 * Design system "Industry" — direção 1B / campo de aço.
 *
 * Portado de industry.css (handoff). Regras que valem em todo o produto:
 *  - raio 0 em tudo: a linguagem é de prancha técnica;
 *  - aço (accent) é a cor da MARCA. Verde, âmbar, roxo e vermelho entram
 *    APENAS como cor de estado — nunca em botão, link ou decoração;
 *  - sem sombra nas telas do app (a landing usa uma só, na peça do hero).
 */
const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: { "2xl": "1280px" },
    },
    extend: {
      colors: {
        papel: "#f2f2f3", // --color-bg
        superficie: "#e9e9ea", // --color-surface
        tinta: "#1d1f20", // --color-text

        aco: {
          100: "#eef6ff",
          200: "#d6ebff",
          300: "#b5d9fd",
          400: "#94bce3",
          500: "#749dc4",
          600: "#597ea3",
          700: "#416180",
          800: "#2c455d",
          900: "#1d2d3d",
          DEFAULT: "#5980a6",
        },

        cinza: {
          100: "#f5f5f8",
          200: "#e7e7ea",
          300: "#d4d4d7",
          400: "#b7b7ba",
          500: "#98989b",
          600: "#7a7a7d",
          700: "#5d5d60",
          800: "#424244",
          900: "#2b2b2d",
        },

        // Alias do aço para o nome antigo, usado em 27 arquivos.
        accent: {
          DEFAULT: "#5980a6",
          hover: "#597ea3",
          foreground: "#f2f2f3",
        },

        /**
         * Cores de estado. Uso exclusivo para status.
         * O vermelho foi definido nesta implementação (o handoff o deixou como
         * pendência, sugerindo #a33a34) e fica reservado a erro de validação.
         */
        estado: {
          gerado: "#2f7d4f",
          rascunho: "#b5761f",
          plano: "#a487e8",
          "plano-texto": "#c9b6f2",
          erro: "#a33a34",
        },

        /**
         * Nomes da paleta anterior, remapeados para a nova.
         *
         * 35 arquivos usam `navy`, 28 usam `ink-`, 27 usam `accent`. Apagá-los
         * quebraria o app inteiro de uma vez. Mantidos como alias: o markup
         * existente continua válido e já adota a identidade nova; a estrutura
         * das telas é reescrita depois, tela a tela.
         */
        navy: {
          50: "#f2f2f3",
          100: "#e9e9ea",
          800: "#2c455d",
          900: "#1d2d3d",
          950: "#151f2b",
          DEFAULT: "#1d2d3d",
        },
        ink: {
          DEFAULT: "#1d1f20",
          secondary: "#5d5d60",
          muted: "#7a7a7d",
        },
        success: "#2f7d4f",
        warning: "#b5761f",
        danger: "#a33a34",
        critical: "#a487e8",
        "border-strong": "#b7b7ba",

        // Tokens shadcn/ui — mantidos para os componentes que já os usam.
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
      },

      /** Fio hairline do sistema: tinta a 16%. */
      borderColor: {
        fio: "color-mix(in srgb, #1d1f20 16%, transparent)",
        "fio-claro": "rgba(242,242,243,.16)",
        "fio-forte": "#1d1f20",
      },

      fontFamily: {
        sans: ["var(--font-barlow)", "system-ui", "sans-serif"],
        display: ["var(--font-barlow-condensed)", "var(--font-barlow)", "sans-serif"],
      },

      fontSize: {
        // Escala do handoff, nos papéis que se repetem.
        kicker: ["0.6875rem", { lineHeight: "1", letterSpacing: "0.16em" }],
        rotulo: ["0.6875rem", { lineHeight: "1", letterSpacing: "0.16em" }],
        codigo: ["0.8125rem", { lineHeight: "1", letterSpacing: "0.12em" }],
      },

      /**
       * "Raio: 0 em tudo." Zerar os apelidos aqui aplica a regra ao markup que
       * já existe (rounded-md, rounded-full, …) sem editar 35 arquivos.
       */
      borderRadius: {
        none: "0",
        sm: "0",
        DEFAULT: "0",
        md: "0",
        lg: "0",
        xl: "0",
        "2xl": "0",
        "3xl": "0",
        full: "0",
      },

      boxShadow: {
        // Sem sombra nas telas do app; `card` fica neutro para não editar 9
        // arquivos só para remover a classe.
        card: "none",
        elevated: "none",
        documento: "0 12px 32px rgba(43,43,45,.22)",
      },

      spacing: {
        gutter: "3.5rem", // 56px — gutter do app
        "gutter-landing": "4.5rem", // 72px — gutter da landing
      },
    },
  },
  plugins: [animate],
};

export default config;
