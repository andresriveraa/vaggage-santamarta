#import "AppDelegate.h"

#import <ReactAppDependencyProvider/RCTAppDependencyProvider.h>
#import <React/RCTBundleURLProvider.h>
#import <React/RCTLinkingManager.h>
#import <React/RCTBridgeModule.h>
#import <React/RCTUtils.h>
#import <AuthenticationServices/AuthenticationServices.h>
#import <GoogleMaps/GoogleMaps.h>

// Runs OAuth inside ASWebAuthenticationSession and hands the callback URL
// straight back to JS. Opening Safari with Linking.openURL depends on Safari
// bouncing back through the custom scheme, which silently fails on iOS and
// leaves the user stuck on the login screen.
@interface AuthSession : NSObject <RCTBridgeModule, ASWebAuthenticationPresentationContextProviding>
@end

@implementation AuthSession {
  ASWebAuthenticationSession *_session;
}

RCT_EXPORT_MODULE();

+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

- (dispatch_queue_t)methodQueue
{
  return dispatch_get_main_queue();
}

RCT_EXPORT_METHOD(open:(NSString *)url
                  callbackScheme:(NSString *)callbackScheme
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)
{
  if (_session != nil) {
    reject(@"auth_session_in_progress", @"An auth session is already in progress", nil);
    return;
  }

  __weak AuthSession *weakSelf = self;
  _session = [[ASWebAuthenticationSession alloc]
            initWithURL:[NSURL URLWithString:url]
      callbackURLScheme:callbackScheme
      completionHandler:^(NSURL *callbackURL, NSError *error) {
        AuthSession *strongSelf = weakSelf;
        if (strongSelf != nil) {
          strongSelf->_session = nil;
        }
        if (callbackURL != nil) {
          resolve(callbackURL.absoluteString);
        } else if (error.code == ASWebAuthenticationSessionErrorCodeCanceledLogin) {
          resolve(nil);
        } else {
          reject(@"auth_session_error", error.localizedDescription, error);
        }
      }];
  _session.presentationContextProvider = self;

  if (![_session start]) {
    _session = nil;
    reject(@"auth_session_error", @"Could not start auth session", nil);
  }
}

- (ASPresentationAnchor)presentationAnchorForWebAuthenticationSession:(ASWebAuthenticationSession *)session
{
  return RCTKeyWindow();
}

@end

@implementation AppDelegate

- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions
{
  // Clave de Maps SDK for iOS: viene del build setting GOOGLE_MAPS_API_KEY a
  // través de la entrada GMSApiKey del Info.plist, para no versionarla.
  NSString *mapsApiKey = [[NSBundle mainBundle] objectForInfoDictionaryKey:@"GMSApiKey"];
  if (mapsApiKey.length > 0) {
    [GMSServices provideAPIKey:mapsApiKey];
  }
  self.moduleName = @"VaggageMobileApp";
  // You can add your custom initial props in the dictionary below.
  // They will be passed down to the ViewController used by React Native.
  self.initialProps = @{};
  self.dependencyProvider = [RCTAppDependencyProvider new];
  // The window is created per scene in SceneDelegate (UIScene life cycle is
  // mandatory when building with the iOS 27 SDK).
  self.automaticallyLoadReactNativeWindow = NO;

  return [super application:application didFinishLaunchingWithOptions:launchOptions];
}

- (UISceneConfiguration *)application:(UIApplication *)application
    configurationForConnectingSceneSession:(UISceneSession *)connectingSceneSession
                                   options:(UISceneConnectionOptions *)options
{
  return [[UISceneConfiguration alloc] initWithName:@"Default Configuration"
                                        sessionRole:connectingSceneSession.role];
}

- (BOOL)application:(UIApplication *)application
            openURL:(NSURL *)url
            options:(NSDictionary<UIApplicationOpenURLOptionsKey, id> *)options
{
  return [RCTLinkingManager application:application openURL:url options:options];
}

- (NSURL *)sourceURLForBridge:(RCTBridge *)bridge
{
  return [self bundleURL];
}

- (NSURL *)bundleURL
{
#if DEBUG
  return [[RCTBundleURLProvider sharedSettings] jsBundleURLForBundleRoot:@"index"];
#else
  return [[NSBundle mainBundle] URLForResource:@"main" withExtension:@"jsbundle"];
#endif
}

@end

@interface SceneDelegate : UIResponder <UIWindowSceneDelegate>
@property (nonatomic, strong) UIWindow *window;
@end

@implementation SceneDelegate

- (void)scene:(UIScene *)scene
    willConnectToSession:(UISceneSession *)session
                 options:(UISceneConnectionOptions *)connectionOptions
{
  if (![scene isKindOfClass:[UIWindowScene class]]) {
    return;
  }
  AppDelegate *appDelegate = (AppDelegate *)RCTSharedApplication().delegate;

  // With scenes, a URL that cold-starts the app arrives here instead of in
  // launchOptions; pass it along so Linking.getInitialURL() still sees it.
  NSMutableDictionary *launchOptions = [NSMutableDictionary dictionary];
  NSURL *initialURL = connectionOptions.URLContexts.anyObject.URL;
  if (initialURL != nil) {
    launchOptions[UIApplicationLaunchOptionsURLKey] = initialURL;
  }

  self.window = [[UIWindow alloc] initWithWindowScene:(UIWindowScene *)scene];
  appDelegate.window = self.window;
  [appDelegate.reactNativeFactory startReactNativeWithModuleName:appDelegate.moduleName
                                                        inWindow:self.window
                                               initialProperties:appDelegate.initialProps
                                                   launchOptions:launchOptions];
}

- (void)scene:(UIScene *)scene openURLContexts:(NSSet<UIOpenURLContext *> *)URLContexts
{
  for (UIOpenURLContext *context in URLContexts) {
    [RCTLinkingManager application:RCTSharedApplication() openURL:context.URL options:@{}];
  }
}

@end
