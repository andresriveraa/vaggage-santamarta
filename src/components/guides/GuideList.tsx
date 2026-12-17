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
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useCities} from '../../context/CitiesContext';
import {useAuth} from '../../context/AuthContext';
import colors from '../../constants/colors';
import fonts from '../../constants/typography';
import GuideCard from '../GuideCard/GuideCard';
import ProfileIcon from '../icons/ProfileIcon';
import type {RootStackParamList} from '../../AppContent';

// Pantalla "Tus guías" (mobile.jpg, último cuadro): pestañas por ciudad y una
// tarjeta por guía. La foto de perfil abre Perfil y "comenzar" abre el mapa.

const COPY = {
  es: {
    title: 'Tus guías',
    empty: 'No hay guías disponibles por ahora.',
    error: 'No se pudieron cargar las guías.',
    retry: 'Reintentar',
    points: 'paradas',
    start: 'comenzar',
    profile: 'Perfil',
  },
  en: {
    title: 'Your guides',
    empty: 'No guides available right now.',
    error: 'Guides could not be loaded.',
    retry: 'Retry',
    points: 'stops',
    start: 'start',
    profile: 'Profile',
  },
};

function GuideList() {
  const {lang, user} = useAuth();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const {cities, isLoading, hasError, reload} = useCities();
  const copy = COPY[lang];

  const citiesWithGuides = cities.filter(city => city.guides.length > 0);
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const selectedCity =
    citiesWithGuides.find(city => city.id === selectedCityId) ??
    citiesWithGuides[0] ??
    null;

  const avatarUrl: string | undefined =
    user?.user_metadata?.avatar_url ?? user?.user_metadata?.picture;

  return (
    <View style={[styles.container, {paddingTop: insets.top + 16}]}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {copy.title}
        </Text>
        <Pressable
          style={styles.avatarButton}
          onPress={() => navigation.navigate('Profile')}
          accessibilityRole="button"
          accessibilityLabel={copy.profile}>
          {avatarUrl ? (
            <Image source={{uri: avatarUrl}} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <ProfileIcon size={20} color={colors.palette.white} />
            </View>
          )}
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color={colors.palette.blue} />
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
                  style={[styles.cityTab, isSelected && styles.cityTabSelected]}
                  onPress={() => setSelectedCityId(city.id)}
                  accessibilityRole="tab"
                  accessibilityState={{selected: isSelected}}>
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

          <ScrollView
            key={selectedCity.id}
            style={styles.list}
            contentContainerStyle={[
              styles.listContent,
              {paddingBottom: insets.bottom + 32},
            ]}
            showsVerticalScrollIndicator={false}>
            {selectedCity.guides.map((guide, index) => (
              <GuideCard
                key={guide.id}
                guide={guide}
                citySlug={selectedCity.slug}
                shape={index % 2 === 0 ? 'trapezoid' : 'house'}
                pointsLabel={copy.points}
                startLabel={copy.start}
                onPress={() => navigation.navigate('MapGuide', {guide})}
              />
            ))}
          </ScrollView>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.palette.white,
    paddingHorizontal: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 30,
    color: colors.palette.blue,
  },
  avatarButton: {
    borderRadius: 24,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  avatarFallback: {
    backgroundColor: colors.palette.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cityTabs: {
    flexGrow: 0,
    marginBottom: 20,
  },
  cityTabsContent: {
    gap: 8,
  },
  cityTab: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.palette.blue,
    backgroundColor: colors.palette.white,
  },
  cityTabSelected: {
    backgroundColor: colors.palette.blue,
  },
  cityTabText: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.palette.black,
  },
  cityTabTextSelected: {
    color: colors.palette.white,
  },
  list: {
    flex: 1,
  },
  listContent: {
    gap: 24,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 80,
    gap: 16,
  },
  emptyText: {
    fontFamily: fonts.regular,
    color: colors.palette.black,
    fontSize: 15,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: colors.palette.blue,
    paddingHorizontal: 24,
    paddingVertical: 10,
  },
  retryText: {
    fontFamily: fonts.medium,
    color: colors.palette.white,
    fontSize: 15,
  },
});

export default GuideList;
