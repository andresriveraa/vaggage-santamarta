import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useAuth} from '../../context/AuthContext';
import colors from '../../constants/colors';
import fonts from '../../constants/typography';
import type {AppLang} from '../../constants/lang';
import KuascuaLogotype from '../brand/KuascuaLogotype';
import {isOnboardingCompleted, saveLang} from '../../useAppContente';
import type {RootStackParamList} from '../../AppContent';

type Props = NativeStackScreenProps<RootStackParamList, 'LngSelect'>;

function LanguagePicker({navigation}: Props) {
  const {setLang} = useAuth();

  const onSelect = async (lang: AppLang) => {
    setLang(lang);
    await saveLang(lang);
    // Primera vez: el onboarding va justo después de elegir idioma.
    navigation.replace((await isOnboardingCompleted()) ? 'Login' : 'Onboarding');
  };

  return (
    <View style={styles.container}>
      <KuascuaLogotype width={200} color={colors.palette.white} />
      <Text style={styles.title}>Selecciona tu idioma</Text>
      <Text style={styles.subtitle}>Choose your language</Text>
      <View style={styles.buttons}>
        <Pressable
          style={({pressed}) => [styles.button, pressed && styles.buttonPressed]}
          onPress={() => onSelect('es')}
          accessibilityRole="button">
          <Text style={styles.code}>ES</Text>
          <Text style={styles.langName}>Español</Text>
        </Pressable>
        <Pressable
          style={({pressed}) => [styles.button, pressed && styles.buttonPressed]}
          onPress={() => onSelect('en')}
          accessibilityRole="button">
          <Text style={styles.code}>EN</Text>
          <Text style={styles.langName}>English</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.palette.blue,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  title: {
    marginTop: 48,
    fontFamily: fonts.bold,
    fontSize: 24,
    color: colors.palette.white,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 16,
    color: 'rgba(255,255,255,0.75)',
    marginBottom: 40,
  },
  buttons: {
    flexDirection: 'row',
    gap: 16,
  },
  button: {
    backgroundColor: colors.palette.white,
    paddingVertical: 22,
    paddingHorizontal: 28,
    alignItems: 'center',
    minWidth: 130,
  },
  buttonPressed: {
    backgroundColor: colors.palette.cream,
  },
  code: {
    fontFamily: fonts.bold,
    fontSize: 26,
    color: colors.palette.blue,
    marginBottom: 6,
  },
  langName: {
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.palette.black,
  },
});

export default LanguagePicker;
