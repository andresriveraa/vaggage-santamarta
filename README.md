This is a new [**React Native**](https://reactnative.dev) project, bootstrapped using [`@react-native-community/cli`](https://github.com/react-native-community/cli).

# Getting Started

>**Note**: Make sure you have completed the [React Native - Environment Setup](https://reactnative.dev/docs/environment-setup) instructions till "Creating a new application" step, before proceeding.

## Step 1: Start the Metro Server

First, you will need to start **Metro**, the JavaScript _bundler_ that ships _with_ React Native.

To start Metro, run the following command from the _root_ of your React Native project:

```bash
# using npm
npm start

# OR using Yarn
yarn start
```

## Step 2: Start your Application

Let Metro Bundler run in its _own_ terminal. Open a _new_ terminal from the _root_ of your React Native project. Run the following command to start your _Android_ or _iOS_ app:

### For Android

```bash
# using npm
npm run android

# OR using Yarn
yarn android
```

### For iOS

```bash
# using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up _correctly_, you should see your new app running in your _Android Emulator_ or _iOS Simulator_ shortly provided you have set up your emulator/simulator correctly.

This is one way to run your app — you can also run it directly from within Android Studio and Xcode respectively.

## Step 3: Modifying your App

Now that you have successfully run the app, let's modify it.

1. Open `App.tsx` in your text editor of choice and edit some lines.
2. For **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Developer Menu** (<kbd>Ctrl</kbd> + <kbd>M</kbd> (on Window and Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (on macOS)) to see your changes!

   For **iOS**: Hit <kbd>Cmd ⌘</kbd> + <kbd>R</kbd> in your iOS Simulator to reload the app and see your changes!

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [Introduction to React Native](https://reactnative.dev/docs/getting-started).

# Publicar en Google Play

El build de release de Android se firma con la **upload key** de Google Play. El
keystore y sus contraseñas nunca van en el repo (`*.keystore` está en
`.gitignore`); Gradle los lee de `~/.gradle/gradle.properties`. Si falta alguna
de las cuatro propiedades, `bundleRelease`/`assembleRelease` se detienen con un
error en lugar de firmar con la llave de debug, que Google Play rechaza.

1. Ten el keystore de la upload key fuera del repo, por ejemplo
   `~/keys/kuascua-upload.keystore`. Si no existe aún (o perdiste la anterior),
   créalo así y guarda las contraseñas en un gestor de contraseñas:

   ```sh
   keytool -genkeypair -v -storetype PKCS12 \
     -keystore ~/keys/kuascua-upload.keystore \
     -alias kuascua-upload -keyalg RSA -keysize 2048 -validity 10000
   ```

   Con una llave nueva para una app ya publicada, primero pide en Play Console
   *Configuración > Integridad de la app > Restablecer la clave de subida* y
   sube el certificado (`keytool -export -rfc -keystore ... -alias kuascua-upload -file upload_certificate.pem`).

2. Agrega a `~/.gradle/gradle.properties` (en tu usuario, no en `android/`):

   ```properties
   KUASCUA_UPLOAD_STORE_FILE=/Users/<tu-usuario>/keys/kuascua-upload.keystore
   KUASCUA_UPLOAD_STORE_PASSWORD=********
   KUASCUA_UPLOAD_KEY_ALIAS=kuascua-upload
   KUASCUA_UPLOAD_KEY_PASSWORD=********
   ```

3. Sube `versionCode` y `versionName` en `android/app/build.gradle` y genera el
   bundle:

   ```sh
   cd android && ./gradlew bundleRelease
   ```

   El archivo queda en `android/app/build/outputs/bundle/release/app-release.aab`.
   Para confirmar con qué llave quedó firmado:
   `keytool -printcert -jarfile android/app/build/outputs/bundle/release/app-release.aab`.

# Troubleshooting

If you can't get this to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.
