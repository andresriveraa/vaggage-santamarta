import {ImageSourcePropType} from 'react-native';

// Fotos por ciudad (slug de `cities`). Mientras no todas las ciudades tengan
// foto propia, las que falten caen al placeholder de Bogotá.
const CITY_IMAGES: Record<string, ImageSourcePropType> = {
  bogota: require('../../assets/cities/bogota.jpg'),
  medellin: require('../../assets/cities/medellin.jpg'),
};

const DEFAULT_CITY_IMAGE = CITY_IMAGES.bogota;

export function getCityImage(citySlug?: string): ImageSourcePropType {
  if (citySlug && CITY_IMAGES[citySlug]) {
    return CITY_IMAGES[citySlug];
  }
  return DEFAULT_CITY_IMAGE;
}
