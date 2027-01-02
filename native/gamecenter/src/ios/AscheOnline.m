#import <Cordova/CDVPlugin.h>
#import <GameKit/GameKit.h>

// Game Center introduces two players to each other. Afterwards short texts
// travel between the two devices; what they mean is decided in online.js.
@interface AscheOnline : CDVPlugin <GKMatchmakerViewControllerDelegate, GKMatchDelegate, GKLocalPlayerListener>
@property (nonatomic, copy) NSString* callbackId;
@property (nonatomic, strong) GKMatch* match;
@property (nonatomic, strong) GKInvite* invite;
@property (nonatomic, strong) UIViewController* signIn;
@property (nonatomic, assign) BOOL begun;
@property (nonatomic, assign) BOOL listening;
- (void)start:(CDVInvokedUrlCommand*)command;
- (void)login:(CDVInvokedUrlCommand*)command;
- (void)find:(CDVInvokedUrlCommand*)command;
- (void)send:(CDVInvokedUrlCommand*)command;
- (void)leave:(CDVInvokedUrlCommand*)command;
@end

@implementation AscheOnline

- (void)emit:(NSDictionary*)event
{
    if (!self.callbackId) return;
    CDVPluginResult* result = [CDVPluginResult resultWithStatus:CDVCommandStatus_OK messageAsDictionary:event];
    [result setKeepCallbackAsBool:YES];
    [self.commandDelegate sendPluginResult:result callbackId:self.callbackId];
}

// Apple's number and, if there is one, the status of its server.
- (NSString*)reason:(NSError*)error
{
    NSString* text = [NSString stringWithFormat:@"%@ %ld", error.domain, (long)error.code];
    for (NSError* one = error; one; one = one.userInfo[NSUnderlyingErrorKey]) {
        id status = one.userInfo[@"GKServerStatusCode"];
        if (status) return [text stringByAppendingFormat:@" / %@", status];
    }
    return text;
}

// Screen Time can forbid games with others altogether.
- (NSDictionary*)player
{
    GKLocalPlayer* me = GKLocalPlayer.localPlayer;
    return @{@"type": @"player", @"signed": @(me.isAuthenticated), @"barred": @(me.isAuthenticated && me.isMultiplayerGamingRestricted)};
}

- (void)start:(CDVInvokedUrlCommand*)command
{
    self.callbackId = command.callbackId;
    __weak AscheOnline* weakSelf = self;
    dispatch_async(dispatch_get_main_queue(), ^{
        GKLocalPlayer.localPlayer.authenticateHandler = ^(UIViewController* sheet, NSError* error) {
            AscheOnline* me = weakSelf;
            if (!me) return;
            me.signIn = sheet;
            if (sheet) {
                [me.viewController presentViewController:sheet animated:YES completion:nil];
                return;
            }
            BOOL signedIn = GKLocalPlayer.localPlayer.isAuthenticated;
            if (signedIn && !me.listening) {
                me.listening = YES;
                [GKLocalPlayer.localPlayer registerListener:me];
            }
            [me emit:[me player]];
        };
    });
}

// iOS offers the sign-in sheet by itself. A second wish only asks for the state.
- (void)login:(CDVInvokedUrlCommand*)command
{
    dispatch_async(dispatch_get_main_queue(), ^{
        if (self.signIn.presentingViewController) return;
        if (self.signIn && !GKLocalPlayer.localPlayer.isAuthenticated) {
            [self.viewController presentViewController:self.signIn animated:YES completion:nil];
            return;
        }
        [self emit:[self player]];
    });
}

- (void)show:(GKMatchmakerViewController*)sheet
{
    if (!sheet) { [self emit:@{@"type": @"error"}]; return; }
    sheet.matchmakerDelegate = self;
    UIViewController* open = self.viewController.presentedViewController;
    if (open && !open.isBeingDismissed) {
        [self.viewController dismissViewControllerAnimated:NO completion:^{
            [self.viewController presentViewController:sheet animated:YES completion:nil];
        }];
    } else {
        [self.viewController presentViewController:sheet animated:YES completion:nil];
    }
}

- (void)find:(CDVInvokedUrlCommand*)command
{
    dispatch_async(dispatch_get_main_queue(), ^{
        [self close];
        if (!GKLocalPlayer.localPlayer.isAuthenticated) { [self emit:[self player]]; return; }
        // Apple's own sheet hides why a search fails. This question is answered with the reason.
        [GKMatchmaker.sharedMatchmaker queryActivityWithCompletionHandler:^(NSInteger activity, NSError* error) {
            dispatch_async(dispatch_get_main_queue(), ^{
                [self emit:@{@"type": @"activity", @"count": @(activity), @"code": error ? [self reason:error] : @""}];
            });
        }];
        GKMatchRequest* request = [[GKMatchRequest alloc] init];
        request.minPlayers = 2;
        request.maxPlayers = 2;
        [self show:[[GKMatchmakerViewController alloc] initWithMatchRequest:request]];
    });
}

// Somebody accepted an invitation in Messages or in Game Center.
- (void)player:(GKPlayer*)player didAcceptInvite:(GKInvite*)invite
{
    dispatch_async(dispatch_get_main_queue(), ^{
        [self close];
        [self emit:@{@"type": @"invite"}];
        [self show:[[GKMatchmakerViewController alloc] initWithInvite:invite]];
    });
}

- (void)matchmakerViewControllerWasCancelled:(GKMatchmakerViewController*)sheet
{
    [sheet dismissViewControllerAnimated:YES completion:nil];
    [self emit:@{@"type": @"cancel"}];
}

- (void)matchmakerViewController:(GKMatchmakerViewController*)sheet didFailWithError:(NSError*)error
{
    [sheet dismissViewControllerAnimated:YES completion:nil];
    [self emit:@{@"type": @"error", @"code": [self reason:error]}];
}

- (void)matchmakerViewController:(GKMatchmakerViewController*)sheet didFindMatch:(GKMatch*)match
{
    [sheet dismissViewControllerAnimated:YES completion:nil];
    self.begun = NO;
    self.match = match;
    match.delegate = self;
    [self beginIfReady];
}

- (void)beginIfReady
{
    if (self.begun || !self.match || self.match.expectedPlayerCount > 0 || self.match.players.count == 0) return;
    self.begun = YES;
    [GKMatchmaker.sharedMatchmaker finishMatchmakingForMatch:self.match];
    [self emit:@{@"type": @"match", @"name": self.match.players.firstObject.displayName ?: @""}];
}

- (void)match:(GKMatch*)match player:(GKPlayer*)player didChangeConnectionState:(GKPlayerConnectionState)state
{
    dispatch_async(dispatch_get_main_queue(), ^{
        if (match != self.match) return;
        if (state == GKPlayerStateConnected) [self beginIfReady];
        if (state == GKPlayerStateDisconnected) [self lost];
    });
}

- (void)match:(GKMatch*)match didFailWithError:(NSError*)error
{
    dispatch_async(dispatch_get_main_queue(), ^{ if (match == self.match) [self lost]; });
}

- (void)lost
{
    BOOL begun = self.begun;
    [self close];
    [self emit:@{@"type": begun ? @"left" : @"error"}];
}

- (void)match:(GKMatch*)match didReceiveData:(NSData*)data fromRemotePlayer:(GKPlayer*)player
{
    NSString* text = data.length <= 65536 ? [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding] : nil;
    if (!text) return;
    dispatch_async(dispatch_get_main_queue(), ^{
        if (match != self.match) return;
        // The first words can arrive before the connection is reported.
        [self beginIfReady];
        [self emit:@{@"type": @"data", @"text": text}];
    });
}

- (void)send:(CDVInvokedUrlCommand*)command
{
    NSString* text = [command argumentAtIndex:0 withDefault:nil andClass:[NSString class]];
    NSData* data = [text dataUsingEncoding:NSUTF8StringEncoding];
    if (!data || !self.match) return;
    BOOL sure = [[command argumentAtIndex:1 withDefault:@NO andClass:[NSNumber class]] boolValue];
    [self.match sendDataToAllPlayers:data
                        withDataMode:sure ? GKMatchSendDataReliable : GKMatchSendDataUnreliable
                               error:nil];
}

// The last words still need a moment to go out.
- (void)leave:(CDVInvokedUrlCommand*)command
{
    dispatch_async(dispatch_get_main_queue(), ^{
        GKMatch* match = self.match;
        match.delegate = nil;
        self.match = nil;
        self.begun = NO;
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(0.6 * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{ [match disconnect]; });
    });
}

- (void)close
{
    self.match.delegate = nil;
    [self.match disconnect];
    self.match = nil;
    self.begun = NO;
}

// The page was loaded again: nobody is left to listen.
- (void)onReset
{
    [self close];
    self.callbackId = nil;
}

@end
