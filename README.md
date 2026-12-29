# Night Owl Food Truck

A cooking game that you can play fully by ear. It is late, the lights are on, and cars pull up to your
food truck. Listen to the order, fry the food, fill the bag, and hand it out of the window. Made for
blind and sighted players alike. For Windows, Linux and Android, and it also runs in a web browser.

## Cooking by ear

You have two fryer baskets. The left one is in your left ear, and the right one is in your right ear.

- Deep bubbles: still cooking.
- A bright crackle with a beat: golden. Take it out now.
- A harsh roar: burning.

A fast bag with golden food gets the best tip. If something is wrong with the bag, the customer tells you,
and you can fix it. Headphones help.

## The keys in the kitchen

- Up and Down, or the number keys: choose a food.
- Left and Right: put it in the left or the right basket, and the same key again takes it out.
- Space: put the food into the bag. Enter: hand the bag out of the window.
- R repeats the order. S says where everything is. E empties the bag. H hoots at the raccoon.
- P is pause. Escape takes a break, and keeps your place.
- F1 help, F2 app voice, F3 sounds, F4 background sounds.

On a phone, there is a button for each of these.

## The people

Mabel, Otis, Rosa, Walt and June come back night after night. Soon they only say "the usual". Remember it
yourself, and the tip is better. When the window closes, they may stay for a minute, and their stories go
on: six chapters each, and your answers matter. When all five stories are told, something happens.

The nights get busier. There are eight things on the menu in the end, four places to park, nine things to
buy in the shop, and 18 badges.

## Pip runs the truck while you are away

After your first night, your helper Pip can keep serving while the game is closed: one customer about every
20 minutes, for up to 8 hours. You get a short notification for each one, and the pay is waiting when you
come back. You can turn the notifications off.

- On Windows, the game waits as an owl beside the clock while Pip works.
- On Linux and Android, only the notifications go on.
- In a web browser, there are no notifications, but the pay is there.

## Make it fit you

Relaxed, Normal and Busy. "No rush" goes further: nothing burns, and nobody loses patience. Practice lets
you hear every sound with its meaning, and cook with nothing at stake. Large text, high contrast, and
pictures for those who can see them; everything in the pictures is also spoken.

Tab and Enter work everywhere. Most buttons have a letter or a number that is said first.

Sign up with your name, and a PIN if you like. Several people can play on one device. The game saves by
itself, also in the middle of a night. Everything stays on your device.

## Voices and sounds

The people speak with Piper AI voices on Windows and Linux. Each voice downloads the first time, 60 to
120 MB. On Android, or if you like it better, the phone's or computer's own voices speak, or your screen
reader does. All sounds and tunes are made by the game itself, uncompressed.

## Install

Every release has:

- Windows: `NightOwlFoodTruck-Setup.exe`, or `NightOwlFoodTruck-Windows.zip`.
- Linux: `NightOwlFoodTruck-Linux-Installer.sh`. Run `bash NightOwlFoodTruck-Linux-Installer.sh`. It works
  on Arch, Debian, Ubuntu, Fedora and NixOS (Sona).
- Android: `NightOwlFoodTruck.apk`.
- Web: `NightOwlFoodTruck-Web.zip`. Unpack it, and open `index.html`.

## Tests

`node tests/test_game.js` plays the whole game, every story to the end, with careful and with clumsy cooks.
The other files in `tests` run the windows on a hidden screen, and the Linux download on each Linux family.

All people and places in this game are made up. Hot oil is dangerous: in a real kitchen, never use a fryer
without somebody who knows how.

Copyright (C) 2026 Carol and Josh (jhdrummer3). GNU AGPL version 3 or later.
