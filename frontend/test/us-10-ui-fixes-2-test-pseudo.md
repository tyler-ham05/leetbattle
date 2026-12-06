// US-10 UI fixes, round 2: pseudocode for the tests in us-10-ui-fixes-2.test.tsx and the
// tests added or changed in rank-retry, home-intro, ladder, ladder-launcher, loader and settings.

 // The rank update after a ladder game (rank-retry.test.tsx)
 //  - Before the result's countdown ends, the result screen (Victory / Defeat) should stay up and show no Continue button
 //  - Once the countdown ends and the rating change is there, the rank update should show with its Continue button
 //  - Once the countdown ends and the rating change never arrived, the player should be sent to /ladder

 // The home screen opens once (home-intro.test.tsx)
 //  - Leaving the home screen part way through its opening and coming back should play no katana opening

 // The Play page heading (ladder.test.tsx, ladder-launcher.test.tsx)
 //  - The page heading should read Ranked
 //  - Opened from the home menu's Play row, Ranked should play the pen wipe
 //  - Opened from the home menu's Play row, Ranked should play the quicker pen wipe
 //  - Opened any other way (reload, typing the address, back from a game), Ranked should show settled
 //  - Opening the page a second time after one Play click should show Ranked settled

 // The home menu (us-10-ui-fixes-2.test.tsx)
 //  - Clicking Play should mark the Ranked opening for the next page
 //  - Clicking Custom Match should still mark the Custom Match opening

 // Ranked's pen wipe (us-10-ui-fixes-2.test.tsx)
 //  - The word should be written in 0.55s
 //  - The wipe should start with no delay

 // The profile rank bar (us-10-ui-fixes-2.test.tsx)
 //  - The bar should not grow in when the page opens
 //  - The bar should have no shine running along it

 // Small capital labels (us-10-ui-fixes-2.test.tsx)
 //  - The profile's labels (Joined, Wins, Rating, Last 10 matches) should use the app font
 //  - The league under the player card's name should use the app font
 //  - The team names on the match start screen should use the app font

 // The profile name (player-card.test.tsx)
 //  - The name should write itself in with the pen wipe, like the Custom Match and Ranked headings

 // Page loaders (loader.test.tsx)
 //  - Settings should play no loader
 //  - Profile should play no loader
 //  - The pen-tip wipe's wordmark (practice, sign in) should scale between 80px and 200px

 // Settings (settings.test.tsx)
 //  - Settings should show no Back button: it is left through the top bar like every other page
