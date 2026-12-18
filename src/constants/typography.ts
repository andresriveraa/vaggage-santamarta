// Google Sans Flex, empaquetada como cuatro instancias estáticas en
// assets/fonts (iOS: UIAppFonts en Info.plist; Android: assets/fonts).
// En React Native cada peso se pide por su nombre PostScript, no con
// `fontWeight`, para que iOS y Android elijan el mismo archivo.
export const fonts = {
  regular: 'GoogleSansFlex-Regular',
  medium: 'GoogleSansFlex-Medium',
  semiBold: 'GoogleSansFlex-SemiBold',
  bold: 'GoogleSansFlex-Bold',
};

export default fonts;
