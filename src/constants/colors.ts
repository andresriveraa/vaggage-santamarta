// Paleta de marca Kuascua (brand-colors.svg / colors-kuascua.afpalette).
const palette = {
  blue: '#5278EF', // rgb(82,120,239)
  orange: '#FC5001', // rgb(252,80,1)
  yellow: '#F5E058', // rgb(245,224,88)
  cream: '#F3E9E3', // rgb(243,233,227)
  black: '#222222', // rgb(34,34,34)
  white: '#FFFFFF',
};

// Roles semánticos que usan las pantallas. Mantienen los nombres que tenía la
// paleta verde anterior para que cada pantalla cambie de color sin reescribir
// sus estilos.
const brand = {
  primary: palette.blue,
  primaryShadow: '#3E5FCB',
  secondary: palette.orange,
  accent: palette.yellow,
  background: palette.blue,
  surface: palette.cream,
  textPrimary: palette.black,
  textSecondary: palette.blue,
};

const grey = {
  primary: '#6B7280',
  secondary: '#9CA3AF',
  tertiary: '#D1D5DB',
  background: '#F3F4F6',
  textPrimary: '#111827',
  textSecondary: '#6B7280',
};

const white = {
  primary: '#FFFFFF',
  secondary: '#E5E5E5',
};

const colors = {
  palette,
  brand,
  white,
  grey,
};

export default colors;
