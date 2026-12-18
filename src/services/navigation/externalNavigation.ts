import {Alert, Linking, Platform} from 'react-native';
import type {AppLang} from '../../constants/lang';
import type {Coords} from '../guidance';

// Modo lejano: cuando el punto queda a más de un paseo, la app no intenta
// competir con Google Maps o Waze en transporte público o en carro. Se ofrece
// abrir la app que el usuario prefiera, con el punto como destino.

const COPY: Record<AppLang, {title: string; message: string; cancel: string}> = {
  es: {
    title: 'Cómo llegar',
    message: 'Abre tu app de mapas para llegar en transporte hasta el punto.',
    cancel: 'Cancelar',
  },
  en: {
    title: 'Get there',
    message: 'Open your maps app to get to the stop by transit or car.',
    cancel: 'Cancel',
  },
};

// Enlaces universales (https): abren la app si está instalada y, si no, la
// versión web. Así no hace falta declarar esquemas en el Info.plist.
const googleMapsUrl = ({latitude, longitude}: Coords) =>
  `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=transit`;
const wazeUrl = ({latitude, longitude}: Coords) =>
  `https://waze.com/ul?ll=${latitude},${longitude}&navigate=yes`;
// Apple Maps siempre está en iOS. dirflg=r = transporte público.
const appleMapsUrl = ({latitude, longitude}: Coords) =>
  `maps://?daddr=${latitude},${longitude}&dirflg=r`;

const open = (url: string) =>
  Linking.openURL(url).catch(error => console.warn('[externalNavigation]', error));

export function openExternalNavigation(destination: Coords, lang: AppLang): void {
  const t = COPY[lang];
  Alert.alert(t.title, t.message, [
    {text: 'Google Maps', onPress: () => open(googleMapsUrl(destination))},
    ...(Platform.OS === 'ios'
      ? [{text: 'Apple Maps', onPress: () => open(appleMapsUrl(destination))}]
      : []),
    {text: 'Waze', onPress: () => open(wazeUrl(destination))},
    {text: t.cancel, style: 'cancel' as const},
  ]);
}
