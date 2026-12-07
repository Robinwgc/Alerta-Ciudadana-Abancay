import Aura from '@primeng/themes/aura';
import { definePreset } from '@primeng/themes';

/**
 * Preset institucional de Alerta Ciudadana Abancay.
 *
 * Dirección visual:
 * - Petróleo / verde profundo como color primario.
 * - Neutros cálidos tipo papel para el modo claro.
 * - Carbón con subtono verde para el modo oscuro.
 * - Ámbar e índigo como acentos; el rojo queda reservado para criticidad.
 */
export const AlertaPreset = definePreset(Aura, {
  primitive: {
    borderRadius: {
      none: '0',
      xs: '0.25rem',
      sm: '0.5rem',
      md: '0.625rem',
      lg: '0.875rem',
      xl: '1.25rem'
    }
  },

  semantic: {
    transitionDuration: '250ms',
    disabledOpacity: '0.55',

    focusRing: {
      width: '2px',
      style: 'solid',
      color: '{primary.color}',
      offset: '2px',
      shadow: 'none'
    },

    primary: {
      50: '#edf7f4',
      100: '#d4ebe4',
      200: '#acd9ce',
      300: '#7cc0b2',
      400: '#4a9f92',
      500: '#2c8477',
      600: '#216b61',
      700: '#1d574f',
      800: '#1a4741',
      900: '#183c37',
      950: '#0b2421'
    },

    formField: {
      paddingX: '0.875rem',
      paddingY: '0.625rem',
      borderRadius: '0.625rem',
      focusRing: {
        width: '2px',
        style: 'solid',
        color: '{primary.color}',
        offset: '1px',
        shadow: 'none'
      }
    },

    content: {
      borderRadius: '1rem'
    },

    list: {
      option: {
        borderRadius: '0.5rem'
      }
    },

    overlay: {
      select: {
        borderRadius: '0.875rem',
        shadow: '0 12px 32px -16px rgba(35, 32, 27, 0.24)'
      },
      popover: {
        borderRadius: '0.875rem',
        padding: '0.75rem',
        shadow: '0 12px 32px -16px rgba(35, 32, 27, 0.24)'
      },
      modal: {
        borderRadius: '1.25rem',
        padding: '1.5rem',
        shadow: '0 28px 64px -28px rgba(35, 32, 27, 0.3)'
      }
    },

    colorScheme: {
      light: {
        surface: {
          0: '#ffffff',
          50: '#f8f7f3',
          100: '#f1efe9',
          200: '#e6e2d8',
          300: '#d7d1c4',
          400: '#b4ab9c',
          500: '#8b8273',
          600: '#675f52',
          700: '#4c463b',
          800: '#353129',
          900: '#23201b',
          950: '#12110e'
        },
        primary: {
          color: '{primary.700}',
          contrastColor: '#ffffff',
          hoverColor: '{primary.800}',
          activeColor: '{primary.900}'
        },
        highlight: {
          background: '{primary.50}',
          focusBackground: '{primary.100}',
          color: '{primary.800}',
          focusColor: '{primary.900}'
        },
        mask: {
          background: 'rgba(35, 32, 27, 0.46)',
          color: '{surface.200}'
        },
        formField: {
          background: '{surface.0}',
          disabledBackground: '{surface.100}',
          filledBackground: '{surface.50}',
          filledHoverBackground: '{surface.100}',
          filledFocusBackground: '{surface.50}',
          borderColor: '{surface.300}',
          hoverBorderColor: '{surface.400}',
          focusBorderColor: '{primary.700}',
          invalidBorderColor: '#b42318',
          color: '{surface.900}',
          disabledColor: '{surface.500}',
          placeholderColor: '{surface.500}',
          invalidPlaceholderColor: '#b42318',
          floatLabelColor: '{surface.500}',
          floatLabelFocusColor: '{primary.700}',
          floatLabelActiveColor: '{surface.600}',
          floatLabelInvalidColor: '#b42318',
          iconColor: '{surface.500}',
          shadow: '0 1px 2px rgba(35, 32, 27, 0.05)'
        },
        text: {
          color: '{surface.900}',
          hoverColor: '{surface.950}',
          mutedColor: '{surface.600}',
          hoverMutedColor: '{surface.700}'
        },
        content: {
          background: '{surface.0}',
          hoverBackground: '{surface.100}',
          borderColor: '{surface.200}',
          color: '{text.color}',
          hoverColor: '{text.hover.color}'
        },
        overlay: {
          select: {
            background: '{surface.0}',
            borderColor: '{surface.200}',
            color: '{text.color}'
          },
          popover: {
            background: '{surface.0}',
            borderColor: '{surface.200}',
            color: '{text.color}'
          },
          modal: {
            background: '{surface.0}',
            borderColor: '{surface.200}',
            color: '{text.color}'
          }
        },
        list: {
          option: {
            focusBackground: '{surface.100}',
            selectedBackground: '{highlight.background}',
            selectedFocusBackground: '{highlight.focus.background}',
            color: '{text.color}',
            focusColor: '{text.hover.color}',
            selectedColor: '{highlight.color}',
            selectedFocusColor: '{highlight.focus.color}',
            icon: {
              color: '{surface.400}',
              focusColor: '{surface.500}'
            }
          }
        }
      },

      dark: {
        surface: {
          0: '#ffffff',
          50: '#f4f5f1',
          100: '#e4e7e1',
          200: '#c9cec7',
          300: '#a7afa6',
          400: '#838d84',
          500: '#646e65',
          600: '#4c554d',
          700: '#373f38',
          800: '#222a24',
          900: '#151d18',
          950: '#0b100c'
        },
        primary: {
          color: '{primary.300}',
          contrastColor: '#072a24',
          hoverColor: '{primary.200}',
          activeColor: '{primary.100}'
        },
        highlight: {
          background: 'color-mix(in srgb, {primary.300}, transparent 82%)',
          focusBackground: 'color-mix(in srgb, {primary.300}, transparent 74%)',
          color: '#f4f5f1',
          focusColor: '#ffffff'
        },
        mask: {
          background: 'rgba(0, 0, 0, 0.62)',
          color: '{surface.200}'
        },
        formField: {
          background: '{surface.950}',
          disabledBackground: '{surface.800}',
          filledBackground: '{surface.900}',
          filledHoverBackground: '{surface.800}',
          filledFocusBackground: '{surface.900}',
          borderColor: '{surface.600}',
          hoverBorderColor: '{surface.500}',
          focusBorderColor: '{primary.300}',
          invalidBorderColor: '#f58a80',
          color: '{surface.50}',
          disabledColor: '{surface.400}',
          placeholderColor: '{surface.400}',
          invalidPlaceholderColor: '#f58a80',
          floatLabelColor: '{surface.400}',
          floatLabelFocusColor: '{primary.300}',
          floatLabelActiveColor: '{surface.300}',
          floatLabelInvalidColor: '#f58a80',
          iconColor: '{surface.400}',
          shadow: '0 1px 2px rgba(0, 0, 0, 0.3)'
        },
        text: {
          color: '{surface.50}',
          hoverColor: '#ffffff',
          mutedColor: '{surface.300}',
          hoverMutedColor: '{surface.200}'
        },
        content: {
          background: '{surface.900}',
          hoverBackground: '{surface.800}',
          borderColor: '{surface.700}',
          color: '{text.color}',
          hoverColor: '{text.hover.color}'
        },
        overlay: {
          select: {
            background: '{surface.900}',
            borderColor: '{surface.700}',
            color: '{text.color}'
          },
          popover: {
            background: '{surface.900}',
            borderColor: '{surface.700}',
            color: '{text.color}'
          },
          modal: {
            background: '{surface.900}',
            borderColor: '{surface.700}',
            color: '{text.color}'
          }
        },
        list: {
          option: {
            focusBackground: '{surface.800}',
            selectedBackground: '{highlight.background}',
            selectedFocusBackground: '{highlight.focus.background}',
            color: '{text.color}',
            focusColor: '{text.hover.color}',
            selectedColor: '{highlight.color}',
            selectedFocusColor: '{highlight.focus.color}',
            icon: {
              color: '{surface.400}',
              focusColor: '{surface.300}'
            }
          }
        }
      }
    }
  },

  components: {
    button: {
      root: {
        borderRadius: '0.625rem',
        paddingX: '1rem',
        paddingY: '0.625rem',
        iconOnlyWidth: '2.75rem',
        label: {
          fontWeight: '600'
        },
        sm: {
          fontSize: '0.875rem',
          paddingX: '0.75rem',
          paddingY: '0.4rem',
          iconOnlyWidth: '2.25rem'
        },
        lg: {
          fontSize: '1rem',
          paddingX: '1.25rem',
          paddingY: '0.75rem',
          iconOnlyWidth: '3rem'
        },
        focusRing: {
          width: '2px',
          style: 'solid',
          offset: '2px'
        },
        transitionDuration: '150ms'
      },
      colorScheme: {
        light: {
          root: {
            primary: {
              background: '{primary.700}',
              hoverBackground: '{primary.800}',
              activeBackground: '{primary.900}',
              borderColor: '{primary.700}',
              hoverBorderColor: '{primary.800}',
              activeBorderColor: '{primary.900}',
              color: '#ffffff',
              hoverColor: '#ffffff',
              activeColor: '#ffffff'
            }
          }
        },
        dark: {
          root: {
            primary: {
              background: '{primary.300}',
              hoverBackground: '{primary.200}',
              activeBackground: '{primary.100}',
              borderColor: '{primary.300}',
              hoverBorderColor: '{primary.200}',
              activeBorderColor: '{primary.100}',
              color: '#072a24',
              hoverColor: '#072a24',
              activeColor: '#072a24'
            }
          }
        }
      }
    },

    inputtext: {
      root: {
        borderRadius: '0.625rem',
        paddingX: '0.875rem',
        paddingY: '0.625rem'
      }
    },

    select: {
      dropdown: {
        width: '2.75rem'
      }
    },

    dialog: {
      root: {
        borderRadius: '1.25rem'
      },
      header: {
        padding: '1.25rem 1.5rem 0.5rem'
      },
      content: {
        padding: '0 1.5rem 1.5rem'
      },
      footer: {
        padding: '0 1.5rem 1.5rem'
      }
    },

    datatable: {
      headerCell: {
        padding: '0.75rem 1rem'
      },
      bodyCell: {
        padding: '0.875rem 1rem'
      },
      colorScheme: {
        light: {
          headerCell: {
            background: '{surface.50}',
            color: '{text.color}'
          }
        },
        dark: {
          headerCell: {
            background: '{surface.800}',
            color: '{text.color}'
          }
        }
      }
    },

    paginator: {
      root: {
        padding: '0.5rem 1rem',
        gap: '0.25rem',
        borderRadius: '0.75rem'
      },
      navButton: {
        width: '2.25rem',
        height: '2.25rem',
        borderRadius: '0.5rem'
      }
    },

    tag: {
      root: {
        fontSize: '0.75rem',
        fontWeight: '600',
        padding: '0.25rem 0.625rem',
        gap: '0.375rem',
        borderRadius: '999px'
      }
    },

    skeleton: {
      root: {
        borderRadius: '0.5rem'
      }
    }
  }
});
