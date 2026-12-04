// US-10 UI fixes: pseudocode for the tests in us-10-ui-fixes.test.tsx and the
// tests changed in custom-match-page, lobby, home, home-menu-names, ladder-menu
// and editor-theme.

 // Leaving a lobby (lobby.test.tsx)
 //  - Clicking Leave lobby should tell the lobby socket context to leave
 //  - Clicking Leave lobby should send the player to the home page
 //  - When LobbyService closes the lobby under the player, the page should send them to the home page

 // Custom Match page (custom-match-page.test.tsx)
 //  - The page should not ask LobbyService for a list of lobbies
 //  - The page should show no lobby tiles and no "Who can join?" card
 //  - The page should show one "Create a lobby" button
 //  - Clicking Create a lobby should send a POST to LobbyService with no visibility
 //  - While the lobby is being made the button should read "Creating..." and be disabled
 //  - When the host request answers with a code, the code should be written into the four boxes
 //  - When the host request answers with a code, the label above the boxes should read "Your code"
 //  - When the host request answers with a code, the page should say "Opening your lobby..."
 //  - When the host request answers with a code, the player should be sent to /lobby/<that code>
 //  - When the host request fails, the page should say "Could not host a lobby. Try again."
 //  - When the host request fails, the Create a lobby button should be back and enabled
 //  - When the player is already in a lobby, the page should name that lobby
 //  - When the player is already in a lobby, "Rejoin <code>" should send them to /lobby/<code>
 //  - When the player is already in a lobby, "Leave and create new" should send a POST with replace true
 //  - When Leave and create new answers with a code, the player should be sent to /lobby/<that code>
 //  - Typing a full code should hide the Create a lobby button, so only Join <code> is offered

 // The home screen opens once (home-intro.test.tsx)
 //  - The first time the home screen opens in a page load, the title and menu rows should rise in
 //  - Opening the home screen again in the same page load should show the title and rows settled
 //  - After the player logs out, the next home screen should play the opening again

 // The home menu (home.test.tsx, home-menu-names.test.tsx, ladder-menu.test.tsx)
 //  - The home menu should read Play, Custom Match, Practice, Profile, Settings, in that order
 //  - Settings should open /settings
 //  - Arrow down from Settings should wrap round to Play, arrow up from Play to Settings
 //  - Custom Match should be described as "Start a lobby or join one with a code"

 // The account menu (account-menu.test.tsx)
 //  - On the home page the menu should list Profile, Settings and Log out only
 //  - On any other page the menu should list Play, Custom Match and Practice before Profile
 //  - The menu should mark the page the player is on with aria-current
 //  - A page that is not a play page should mark no play page as current

 // Question tabs (editor-theme.test.tsx, editor-tabs.test.tsx)
 //  - One highlight should sit under the tabs, not one on each tab
 //  - The highlight should sit under the open question's number
 //  - Opening the second question should move the highlight one tab along
 //  - The tab of the open question should be bold
