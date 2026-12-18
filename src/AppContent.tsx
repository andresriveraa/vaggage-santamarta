import React from 'react';
import {View} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from '@react-navigation/native-stack';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {stylesApp} from '../App.style';
import GuideList from './components/guides/GuideList';
import LanguagePicker from './components/language/LanguagePicker';
import GuideDetail from './components/tour/MainApp';
import Onboarding from './components/onboarding/Onboarding';
import SplashAnimation from './components/splash/SplashAnimation';
import useAppContent, {
  type AuthInitialRoute,
  markOnboardingCompleted,
} from './useAppContente';
import {useCities} from './context/CitiesContext';
import {CityGuides} from './services/PurchasesService';
import Login from './components/login/Login';
import ProfileScreen from './features/Profile/Profile';
import CreateProfileModal from './features/Profile/CreateProfileModal';

export type RootStackParamList = {
  MapGuide: {guide?: CityGuides};
  LngSelect: undefined;
  Onboarding: undefined;
  Login: undefined;
  GuidesList: undefined;
  Profile?: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function OnboardingScreen({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'Onboarding'>) {
  const onFinish = async () => {
    await markOnboardingCompleted();
    navigation.replace('Login');
  };
  return <Onboarding onFinish={onFinish} />;
}

function AuthStack({initialRoute}: {initialRoute: AuthInitialRoute}) {
  return (
    <Stack.Navigator
      initialRouteName={initialRoute}
      screenOptions={{headerShown: false, animation: 'fade'}}>
      <Stack.Screen name="LngSelect" component={LanguagePicker} />
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      <Stack.Screen name="Login" component={Login} />
    </Stack.Navigator>
  );
}

function MainStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="GuidesList" component={GuideList} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen
        name="MapGuide"
        component={GuideDetail}
        options={{presentation: 'card'}}
      />
    </Stack.Navigator>
  );
}

function AppContent(): React.JSX.Element {
  const logic = useAppContent();
  const {needsProfile, reload} = useCities();
  const isReady = !logic.isLoading && !logic.isAuthLoading;

  return (
    <SafeAreaProvider>
      <View style={stylesApp.flex1}>
        {isReady ? (
          <NavigationContainer>
            {logic.user ? (
              <MainStack />
            ) : (
              <AuthStack initialRoute={logic.authInitialRoute} />
            )}
          </NavigationContainer>
        ) : null}
        {isReady && logic.user && needsProfile ? (
          <CreateProfileModal onCreated={reload} />
        ) : null}
        {logic.isSplashVisible ? (
          <SplashAnimation
            canFinish={isReady}
            onFinish={logic.onSplashFinish}
          />
        ) : null}
      </View>
    </SafeAreaProvider>
  );
}

export default AppContent;
