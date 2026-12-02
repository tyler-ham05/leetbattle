### US-9-2 Join match tests
Render the join page
- User should be able to type 4 characters into a join lobby field
- User should only be able to type alphanumeric characters
- A code typed in lower case should become upper case, since codes are drawn from an upper-case alphabet and matched exactly (the field only displays upper case)
- Only characters a code can have should reach the field: I, O, 0 and 1 are never in a code (they are easy to mix up), so they are dropped as they are typed, in either case
- The field's example code should be one a lobby could really have (no 1)
- On submit, user should make a call to the lobbyservice endpoint /lobby/join/[code]
    - The endpoint should be called with the correct path parameter
    - If the response is a 200, then navigate to lobby/[code]
    - If the response is a 404, display in red text, "Lobby not found, please try again"
    - If the response is any other error, display "Failed to communicate with server, please try again

