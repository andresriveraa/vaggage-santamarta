import React, {useState} from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useCities} from '../../context/CitiesContext';
import colors from '../../constants/colors';
import {useAuth} from '../../context/AuthContext';
import {Link} from '@react-navigation/native';
import GuideStack from '../GuideCard/GuideStack';
import ProfileIcon from '../icons/ProfileIcon';

const COPY = {
  es: {
    title: 'Guías disponibles',
    subtitle: 'Elige una guía para comenzar tu recorrido',
    empty: 'No hay guías disponibles por ahora.',
    error: 'No se pudieron cargar las guías.',
    retry: 'Reintentar',
    points: 'puntos',
  },
  en: {
    title: 'Available guides',
    subtitle: 'Choose a guide to start your tour',
    empty: 'No guides available right now.',
    error: 'Guides could not be loaded.',
    retry: 'Retry',
    points: 'stops',
  },
};

function GuideList() {
  const auth = useAuth();

  const {cities, isLoading, hasError, reload} = useCities();
  const copy = COPY[auth.lang];

  const citiesWithGuides = cities.filter(city => city.guides.length > 0);
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);

  const selectedCity =
    citiesWithGuides.find(city => city.id === selectedCityId) ??
    citiesWithGuides[0] ??
    null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.langButton} onPress={() => auth.toggleLang()}>
          <Text style={styles.langButtonText}>
            {auth.lang === 'es' ? 'EN' : 'ES'}
          </Text>
        </Pressable>
        <Image
          source={require('../../../assets/brand/kuascua-horizontal-small.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <Link style={styles.langButton} screen={'Profile'} params={{}}>
          <ProfileIcon size={18} color={colors.white.primary} />
        </Link>
      </View>

      <Text style={styles.title}>{copy.title}</Text>
      <Text style={styles.subtitle}>{copy.subtitle}</Text>

      {isLoading ? (
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color={colors.white.primary} />
        </View>
      ) : hasError ? (
        <View style={styles.centerContent}>
          <Text style={styles.emptyText}>{copy.error}</Text>
          <Pressable style={styles.retryButton} onPress={reload}>
            <Text style={styles.retryText}>{copy.retry}</Text>
          </Pressable>
        </View>
      ) : citiesWithGuides.length === 0 || !selectedCity ? (
        <View style={styles.centerContent}>
          <Text style={styles.emptyText}>{copy.empty}</Text>
        </View>
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.cityTabs}
            contentContainerStyle={styles.cityTabsContent}>
            {citiesWithGuides.map(city => {
              const isSelected = city.id === selectedCity.id;
              return (
                <Pressable
                  key={city.id}
                  style={[
                    styles.cityTab,
                    isSelected && styles.cityTabSelected,
                  ]}
                  onPress={() => setSelectedCityId(city.id)}>
                  <Text
                    style={[
                      styles.cityTabText,
                      isSelected && styles.cityTabTextSelected,
                    ]}>
                    {city.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <View style={styles.stackContainer}>
            <GuideStack
              key={selectedCity.id}
              guides={selectedCity.guides}
              pointsLabel={copy.points}
              citySlug={selectedCity.slug}
            />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.green.background,
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  logo: {
    width: 156,
    height: 56,
  },
  langButton: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  langButtonText: {
    color: colors.white.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: colors.white.primary,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.6)',
    marginBottom: 24,
  },
  stackContainer: {
    flex: 1,
    paddingBottom: 40,
  },
  cityTabs: {
    flexGrow: 0,
    marginBottom: 20,
  },
  cityTabsContent: {
    gap: 10,
  },
  cityTab: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  cityTabSelected: {
    backgroundColor: colors.white.primary,
    borderColor: colors.white.primary,
  },
  cityTabText: {
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '600',
    fontSize: 14,
  },
  cityTabTextSelected: {
    color: colors.green.textPrimary,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 80,
    gap: 16,
  },
  emptyText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 15,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 22,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  retryText: {
    color: colors.white.primary,
    fontWeight: '600',
    fontSize: 15,
  },
});

export default GuideList;
