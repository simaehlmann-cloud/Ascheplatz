#import <Cordova/CDVPlugin.h>
#import <UIKit/UIKit.h>

@interface AscheHaptics : CDVPlugin
- (void)play:(CDVInvokedUrlCommand*)command;
@end

@implementation AscheHaptics

- (void)play:(CDVInvokedUrlCommand*)command
{
    NSString* kind = [command argumentAtIndex:0 withDefault:@"light" andClass:[NSString class]];
    dispatch_async(dispatch_get_main_queue(), ^{
        if ([kind isEqualToString:@"success"]) {
            [[[UINotificationFeedbackGenerator alloc] init] notificationOccurred:UINotificationFeedbackTypeSuccess];
            return;
        }
        UIImpactFeedbackStyle style = UIImpactFeedbackStyleLight;
        if ([kind isEqualToString:@"medium"]) style = UIImpactFeedbackStyleMedium;
        if ([kind isEqualToString:@"heavy"]) style = UIImpactFeedbackStyleHeavy;
        [[[UIImpactFeedbackGenerator alloc] initWithStyle:style] impactOccurred];
    });
}

@end
