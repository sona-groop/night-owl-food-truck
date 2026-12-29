// SPDX-License-Identifier: AGPL-3.0-or-later
// Night Owl Food Truck: the voices, the menu, the regular customers and their stories, the places
// where the truck parks, the shop and the badges.
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
"use strict";
var NOD = (function () {
var ROLES = [
  { id: "narrator", name: "The narrator", voice: "en_US-ryan-high", pitch: 1, rate: 1 },
  { id: "pip", name: "Pip, your helper", voice: "en_US-kristin-medium", pitch: 1.2, rate: 1.1 },
  { id: "mabel", name: "Mabel", voice: "en_US-amy-medium", pitch: 0.95, rate: 0.92 },
  { id: "otis", name: "Otis", voice: "en_US-joe-medium", pitch: 0.75, rate: 1 },
  { id: "rosa", name: "Rosa", voice: "en_US-hfc_female-medium", pitch: 1.15, rate: 1.05 },
  { id: "walt", name: "Walt", voice: "en_GB-alan-medium", pitch: 0.65, rate: 0.95 },
  { id: "june", name: "June", voice: "en_US-lessac-medium", pitch: 1.05, rate: 1 },
  { id: "man", name: "Other customers, a man", voice: "en_US-hfc_male-medium", pitch: 0.9, rate: 1.05 },
  { id: "woman", name: "Other customers, a woman", voice: "en_GB-cori-high", pitch: 1.1, rate: 1 }
];
var PIPER_VOICES = [["en_US-ryan-high", "Ryan, United States"], ["en_US-kristin-medium", "Kristin, United States"], ["en_US-lessac-medium", "Lessac, United States"], ["en_US-joe-medium", "Joe, United States"],
  ["en_US-hfc_male-medium", "Hal, United States"], ["en_US-hfc_female-medium", "Faith, United States"], ["en_US-amy-medium", "Amy, United States"], ["en_US-norman-medium", "Norman, United States"],
  ["en_US-john-medium", "John, United States"], ["en_GB-alan-medium", "Alan, England"], ["en_GB-cori-high", "Cori, England"], ["en_GB-northern_english_male-medium", "Northern English man"]];

// The menu. cook: seconds in the fryer (0: it is ready to grab). night: from which night it is on the menu.
// one, many: how a customer says it.
var FOODS = [
  { id: "fries", name: "fries", one: "one fries", many: "fries", cook: 12, pay: 3, night: 1 },
  { id: "chicken", name: "chicken", one: "one chicken", many: "chickens", cook: 20, pay: 6, night: 1 },
  { id: "rings", name: "onion rings", one: "one onion rings", many: "onion rings", cook: 16, pay: 4, night: 1 },
  { id: "cola", name: "cola", one: "one cola", many: "colas", cook: 0, pay: 2, night: 1 },
  { id: "corndog", name: "corn dog", one: "one corn dog", many: "corn dogs", cook: 14, pay: 4, night: 3 },
  { id: "coffee", name: "coffee", one: "one coffee", many: "coffees", cook: 0, pay: 2, night: 4 },
  { id: "fish", name: "fish", one: "one fish", many: "fishes", cook: 18, pay: 7, night: 6 },
  { id: "pie", name: "apple pie", one: "one apple pie", many: "apple pies", cook: 10, pay: 5, night: 9 }
];
var NUMBER = ["no", "one", "two", "three", "four", "five", "six"];

// The five regulars. usual: what they always have. quips: said at the window. story: one chapter after
// each visit: [what they say, best answer, reply, second answer, reply, third answer, reply].
var REGULARS = [
  { id: "mabel", name: "Mabel", about: "used to be the voice of the night on the radio", usual: { fries: 1, cola: 1 },
    quips: ["Smells better than the radio station ever did.", "Don't tell anyone that I eat this late.", "This is Mabel, live from your window."],
    bye: ["Stay tuned, honey.", "And that was Mabel. Good night.", "Lovely. Ten out of ten on the dial."],
    story: [
      ["Thirty one years I had the midnight show. Mabel After Dark. I played records for people who could not sleep. Then they put in a computer that plays the records by itself.", "I bet that the computer never said good night.", "It never did! Not once. You get it. A record is only half of a radio show.", "What did you play the most?", "Slow ones. Always the slow ones, after two o'clock.", "Computers do save money.", "So they told me. Nobody asked what else it cost."],
      ["I still wake up at eleven, ready to go on the air. I put on my good shoes, and then I remember. So I come here instead.", "Then this is your new studio. Take the good chair.", "A folding chair, next to a fryer. I have had worse studios, believe me.", "Have you tried warm milk?", "Honey, I have tried every milk there is.", "You could sleep in the daytime.", "Then who would keep the night company?"],
      ["A man at the bus stop knew my voice today. Only from me saying excuse me. He told me that he used to drive a truck, and I kept him awake for eleven years.", "You kept him safe, Mabel.", "I never thought of it that way. I thought that I was talking to a wall with a red light on it.", "Did he want an autograph?", "He wanted to hear the weather. So I gave him the weather.", "Small world.", "Smaller at night. Have you noticed?"],
      ["I found the old microphone in my closet. It is heavy as a frying pan. I said good evening into it, and the cat next door ran away.", "Bring it here. There is a plug by the coffee.", "Here? On a food truck? Well. I would need a table. And a lamp. I am only thinking out loud.", "Is it worth something?", "To a museum, maybe. To me, more.", "Poor cat.", "He will be back. They always come back for the second hour."],
      ["I wrote down a show. Just on paper. It opens with the sound of your fryer. People will think that it is rain.", "I would listen to that every night.", "One listener. That is how I started in the first place, you know. One man, at a gas station.", "Rain and fries. That is new.", "At my age, new is hard to find. I will take it.", "How long is it?", "Until everybody is asleep. That was always the length."],
      ["June knows somebody at the college station. They have a free hour. From midnight to one. And they want a voice, not a computer. I am scared out of my good shoes.", "We will have the radio on. All of us.", "Then I will say good night to you by name. It is Mabel After Dark. And we are back on the air.", "Being scared means that it matters.", "My mother used to say that. She was right about most things.", "You can always say no.", "I could. But I have already ironed the dress."]
    ] },
  { id: "otis", name: "Otis", about: "tells jokes, and walks everywhere", usual: { rings: 1, cola: 1 },
    quips: ["What do you call a sad fry? A down in the dumps spud.", "I walked here. The porch step got me again.", "Why did the onion ring? Because nobody answered the door."],
    bye: ["I would tell you a pizza joke, but it is too cheesy.", "Off I roll. Like an onion.", "See you later, potato."],
    story: [
      ["Do you know that there is an open microphone at the Blue Lamp, on Thursdays? Anyone can tell jokes. I go every week. I sit in the back. I have never gone up.", "Save me a seat. I would laugh.", "You would? Out loud? That already helps. Somebody has to go first.", "What is the worst that could happen?", "Silence. Have you heard silence after a joke? It has a sound.", "Maybe jokes are not for everyone.", "That is what the back row is for, I guess."],
      ["I counted. I have two hundred and six jokes, in a shoe box. My late wife wrote numbers on them, for how loudly she laughed. The best one is a nine.", "What does a ten sound like?", "She said that she was saving the ten. I am still looking for that joke.", "Tell me the nine.", "Not here. A nine needs a chair to fall off.", "That is a lot of paper.", "It is a big shoe box. She had boots."],
      ["I tried a joke on the bus today. The driver laughed so hard that he missed a stop. A lady had to walk back two blocks. She laughed too, later.", "Write the driver's number on the card.", "An eight, I would say. An eight, with a missed stop. That should count extra.", "Was the lady angry?", "Only for one block.", "Careful with buses.", "He opened both doors for me when I got off. Like a king."],
      ["I put my name on the list at the Blue Lamp. Then I took it off again. Then I walked home, and that porch step got me, and I laughed. All by myself, in the dark.", "Tell them about the step. That is your opening.", "The step! It is not even in the shoe box. It is just true. Oh, that is good.", "Fix that step, Otis.", "Walt keeps saying that he will do it. That is why I am worried.", "There is always next week.", "I have been saying that since the spring."],
      ["Walt fixed my porch step. Now there are two steps. I do not know where the second one came from. I got four new jokes out of it.", "Then it was the best repair that he ever made.", "I will tell him so. He will want to do the roof next.", "Is it safe now?", "Safer. I fall in a different direction.", "You should have called a carpenter.", "A carpenter is not funny."],
      ["I did it. Thursday. I went up. I told them about the step, and about the other step. And in the front row a woman laughed just like mine used to. I had to hold on to the stand.", "That sounds like a ten.", "It was. It was the ten. I wrote it down, and I closed the box. Now I need a new box.", "Will you go again?", "Every Thursday. They put my name on the poster. With one t too many.", "I wish that I had been there.", "You were. I told them where I get my onion rings."]
    ] },
  { id: "rosa", name: "Rosa", about: "is a night nurse with a new baby at home", usual: { chicken: 1, cola: 1 },
    quips: ["I'm on my break, so I can't stay long.", "The baby is finally asleep. I texted the whole family.", "If my phone rings, I will take that chicken and run."],
    bye: ["You are a lifesaver, and I know a few.", "Back to work. Thank you!", "Smells like the best part of my shift."],
    story: [
      ["Eleven hours on my feet, and then home to a baby who thinks that three in the morning is party time. His name is Mateo. He weighs less than your bag of potatoes.", "Sit down for a minute. I will watch the clock.", "A whole minute. You have no idea what a present that is.", "Does he like fries?", "He has no teeth. But he looks at them with respect.", "Maybe ask for the day shift.", "I did. There are nine names in front of mine."],
      ["Tonight a man in room twelve could not sleep. He asked me if the owl truck was still outside. He can see your light from his window. He says that it makes the night shorter.", "I will leave the light on until the sun comes up.", "I will tell him. Room twelve. If he waves, wave back.", "Can he have fries?", "Absolutely not. He asked me twice.", "It is only a light bulb.", "At night, nothing is only a light bulb."],
      ["Mateo laughed today. For the first time. My mother held the phone up to him, and I heard it in the supply room, between the bandages. I missed it, and I did not miss it.", "You were there. He heard you laugh back.", "I did laugh back. Into a box of gloves. All right. I am not crying. It is the onion rings.", "What made him laugh?", "My mother sneezed. That is all it took.", "There will be others.", "Everybody says that. There is only one first."],
      ["I have a test on Friday. If I pass, I can teach the new nurses, and I can work in the daytime. I study on the bus. I fall asleep on the bus.", "Then read it to me. I am up anyway.", "Really? All right. Question one. What is the first thing that you do when a patient is afraid? You sit down. That is the real answer. You sit down.", "Drink a coffee.", "I am mostly coffee already.", "Tests are hard.", "So is a night shift. I have done four hundred."],
      ["The man from room twelve went home today. He walked out by himself, past the window, and he asked where the truck was. I told him, that way, follow the smell.", "He came by. He waved with both arms.", "He did? Oh, that is the best thing that I have heard all week. Both arms!", "Did he get his fries?", "On his second day. A small one. Do not tell his doctor.", "That is your job.", "It is. Some nights, it feels like more than that."],
      ["I passed! I start on Monday, in the daytime. I will see Mateo wake up. But I will miss this window. I never thought that I would be sad about a chicken.", "Bring him here for his first fry.", "When he has a tooth! That is a promise. You will see me coming. I will be the one who has slept.", "Who will take your place at night?", "A new one. Sam. Be nice to him. He is scared of the elevator.", "We are open late, not early.", "Then I will stay up late. For once, because I want to."]
    ] },
  { id: "walt", name: "Walt", about: "fixes everything, mostly", usual: { chicken: 1, fries: 1 },
    quips: ["I could cook it myself. I just don't want to.", "I tried to fix my fryer. Now I have no fryer.", "That hinge squeaks. I could look at that hinge."],
    bye: ["Good work. Solid bag, that.", "If anything rattles, call me.", "I have some screws left over. That is normal."],
    story: [
      ["I have a toaster at home with a motor in it. Do not ask me why. It walks. It walked off the counter on Tuesday, and I have not found it since.", "Did you look at the door? Maybe it went out for bread.", "Out for bread! Ha! That is good. I will put a bell on the next one.", "Why does it have a motor?", "I said, do not ask me why.", "You should buy a new one.", "Buy? With nothing left over to fix?"],
      ["Your truck, you know, it was built in nineteen sixty eight. It was an ice cream truck first. I can hear it. The third gear still wants to stop for children.", "What else can you hear in it?", "Somebody loved it. There is new wire next to old wire, all tied with ribbon. Who does that? With ribbon!", "Is it safe?", "The truck is fine. Mind the shelf.", "It just sounds like a truck to me.", "Then you are not listening. And you are supposed to be the good listener."],
      ["I found this behind your fuse box, when I fixed the light. A little tin owl. There is a name scratched into it. Olive.", "She had this truck before me. She named it.", "The Night Owl. Of course. I thought that it was about the hours. I will put her back where I found her. She was holding the whole fuse box up.", "Can I keep it?", "Keep it where it is. I mean it. She is part of the wiring.", "You fixed the light?", "It flickers less. That is a kind of fixed."],
      ["My boy called. First time since the summer. We do not talk so well. He talks, and I hear what is broken, and I want to fix it. He does not want it fixed.", "Then only listen, like you do with a truck.", "Like with an engine. You let it run, and you keep your hands in your pockets. Huh. I can do that. I can try that.", "Call him back.", "I have the phone in my hand. It has been in my hand since Sunday.", "Children are like that.", "So are fathers. That is the trouble."],
      ["I called my boy. I kept my hands in my pockets the whole time. An hour and ten minutes. At the end he asked me how you fix a door that sticks. He asked me!", "So what did you tell him?", "I told him, I do not know, what do you think? And he knew. He knew it all along. He only wanted to tell somebody.", "Candle wax. Rub it with candle wax.", "That is the answer. But it was not the question.", "Good for you, Walt.", "Good for the door, too."],
      ["He is coming on Saturday. My boy. He wants to see the truck with the ribbon in it. And I found the toaster. It was in the bathtub. It got quite far, when you think about it.", "Bring them both. The boy and the toaster.", "We will build you something. The two of us. It will have a bell on it. It may walk a little.", "Is the toaster all right?", "Wet. But proud.", "Saturday is busy.", "Then we will wash the dishes. He is good with water. The toaster is not."]
    ] },
  { id: "june", name: "June", about: "studies the stars, and feeds nine cats", usual: { fries: 2, rings: 1 },
    quips: ["The cats send their regards.", "Clear sky tonight. You can smell it.", "One of these is for me. The other one is for a cat named Pluto."],
    bye: ["Keep looking up!", "Pluto thanks you.", "Good night, and good stars."],
    story: [
      ["I count falling stars for the college. Somebody has to. I sit on the roof, with a blanket and nine cats. They are not all mine. I think that none of them is mine.", "What does a falling star sound like?", "Nobody ever asked me that. On the radio, it goes ping! A tiny whistle. It bounces the signal back. I should listen more, and look less.", "How many tonight?", "Fourteen. And one airplane.", "That sounds cold.", "That is what the cats are for."],
      ["I brought you something. It is a recording. This is a pulsar. It is a dead star, spinning, a thousand light years away. It ticks like a clock. You can hear the sky, if you know how.", "Play that again. I could listen all night.", "I know! Everybody thinks that stars are for the eyes. That is only because the eyes got there first.", "Is it dangerous?", "Only if you stand very close. Like your fryer.", "It sounds like a flat tire.", "A very old, very fast flat tire. Yes."],
      ["There is a professor at the college. She said that I count well, for somebody who did not finish. I left, you know. Two years ago. I ran out of money, and then I ran out of reasons.", "It sounds to me like you never stopped studying.", "On a roof. With cats. For nothing. Huh. Who does that, if they are done with it?", "What was missing?", "One year. Eleven classes. I can tell you their names.", "Counting is useful, too.", "It is. That is how it starts, anyway."],
      ["A cat had kittens in the star box. On top of all my notes. Now I have thirteen cats, and I can not get at Saturn until they are done with it.", "Then name them after what they are sitting on.", "Saturn, Titan, Rhea, and Smudge. Smudge is on the coffee stain.", "Do you need a home for one?", "Walt wants one. He says that he will not improve it.", "Buy a new box.", "It is not about the box. She chose Saturn. I respect that."],
      ["I went to see the professor. I practiced on the cats first. She said that there is money for people who come back. It is called a second light grant. I have to write one page, about why.", "Write about the sound of the falling star.", "The ping. Yes. That the sky was talking the whole time, and somebody at a food truck asked me what it said.", "Only one page?", "One page. I have written nine. They are all about cats.", "Will they take you?", "I do not know. That is the first time in years that I wanted to know."],
      ["They said yes. I start in the fall. And listen, they gave me a key to the big radio dish. At night it is mine. I pointed it at the summer sky, and you know what I heard, right next to the stars? Mabel. Clear as a bell.", "So she is on the air out there, too.", "Forever. That is how it works. It never stops, it only gets further away. Some star will hear about your onion rings.", "Who will feed the cats?", "Otis. He tells them jokes. They stay for the fish.", "Will you still come by?", "Every clear night. And the cloudy ones, too. They are the ones when I need fries."]
    ] }
];
// The night when everybody comes, after all five stories.
var PARTY = [
  ["narrator", "You open the window, and there is no line. There is a crowd. Somebody has hung lamps between the trees."],
  ["mabel", "Good evening. This is Mabel After Dark, and tonight we come to you live, from the Night Owl. That sound, dear listeners, is not rain."],
  ["otis", "Folks, my wife kept a ten for me, and I found it. It was at this window. All right. Why did the owl open a food truck? Because it gave a hoot!"],
  ["rosa", "Mateo has a tooth. One tooth. And he is holding one fry. Look at him. He is not going to let go of it until he is thirty."],
  ["walt", "This is my boy. We made you a sign. It lights up, and it hoots. It should not walk. If it walks, call us."],
  ["june", "Everybody, look up. Or do not look, and listen. I have the dish on the speaker. Hear that? Ping. Somebody up there is making a wish on us."],
  ["pip", "Boss? There is a woman by the back door. She did not want to order. She only put her hand on the truck, and said, still tied with ribbon. Then she asked who runs it now. I said, the best one it ever had. She said to give you this."],
  ["narrator", "It is an apron, with an owl on the pocket. The name Olive is stitched under it. And under that, in new thread, is yours."]
];

// Customers who come once in a while. role, name, what they say first, what they say after.
var STRANGERS = [
  ["man", "A taxi driver", "Evening. Keep the engine running, I always say.", "That goes on the dashboard. Thanks."], ["woman", "A baker", "I start work in an hour. Somebody else should cook for me first.", "I will bring you a loaf some day."],
  ["man", "A trumpet player", "We just finished our last set, and I am starving.", "I would play you a song, but my lips are full."], ["woman", "A bus driver", "Last bus is parked. Feed me.", "You are my favorite stop."],
  ["man", "A security guard", "All quiet out there. Too quiet. My stomach is the loudest thing on the block.", "I will be guarding this very closely."], ["woman", "A painter", "I paint at night. The colors are braver.", "I will paint your truck some day. From the smell alone."],
  ["man", "A lost cyclist", "Is this the way to the river? Never mind. I smell food.", "Now I am not lost. I am having a picnic."], ["woman", "A street sweeper", "I clean up after everybody. Tonight, I would like some crumbs of my own.", "No crumbs left behind. That is a promise."],
  ["man", "A student", "My test is in six hours. I know nothing, and I am hungry.", "I still know nothing. But I am full."], ["woman", "A florist", "The flower market opens at four. This is my breakfast.", "Wonderful. You should smell my van. It is confused now."],
  ["man", "A man in a tuxedo", "I ran away from a wedding. Not mine. The food was tiny.", "Now this is a dinner."], ["woman", "A piano tuner", "Your fryer is a little flat. I like it.", "That crunch was a perfect C."],
  ["man", "A fisherman", "The fish are asleep. I am not.", "If I catch a big one, it is yours."], ["woman", "A mystery writer", "Do not mind me. I am looking for a clue. Or a snack.", "The case of the empty bag. Solved."]
];

// Where the truck parks. night: from which night. amb: its sound.
var PLACES = [
  { id: "corner", name: "The corner lot", night: 1, amb: "amb_city", about: "A quiet corner, with a street lamp that hums." },
  { id: "harbor", name: "The harbor", night: 3, amb: "amb_harbor", about: "Boats knock on the pier, and the fog horn calls. People here love fish.", like: "fish" },
  { id: "ballpark", name: "The ballpark", night: 5, amb: "amb_ballpark", about: "The game is over, and everybody is hungry. They want corn dogs.", like: "corndog" },
  { id: "campus", name: "The college", night: 8, amb: "amb_crickets", about: "Crickets, bicycles, and students who should be asleep. They run on coffee.", like: "coffee" }
];
var WEATHER = { clear: "The sky is clear.", rain: "It is raining, and it drums on the roof.", fog: "There is fog all around the truck." };

// [id, name, prices of each level, what it does]
var SHOP = [
  ["timer", "Fryer timer", [25], "A bell rings on the side of the basket when the food is ready."],
  ["heat", "Stronger burners", [60, 140], "Everything cooks faster."],
  ["basket", "Bigger baskets", [70, 170], "One more of the same food in each basket."],
  ["lamp", "Heat lamp", [45], "Food on the counter stays hot much longer."],
  ["chair", "Folding chairs, and a string of lights", [40, 90], "Customers wait longer before they lose patience."],
  ["sign", "Bigger sign", [80, 180], "One more customer every night."],
  ["helper", "Teach Pip", [50, 130, 250], "Pip earns more when the truck runs without you. From level 2, Pip also saves food before it burns, once a night. From level 3, twice."],
  ["horn", "Musical horn", [30], "Press H, and the owl plays a tune."],
  ["plant", "A plant for the window", [10], "It does nothing. Everybody says hello to it."]
];
var BADGES = [
  ["first", "First Bag", "hand out your first bag"], ["night", "Night Shift", "finish your first night"], ["golden10", "Golden Touch", "cook 10 perfectly golden baskets"], ["golden100", "Master Fryer", "cook 100 perfectly golden baskets"],
  ["perfect", "Not One Mistake", "finish a night with every order right the first time"], ["noburn", "No Smoke", "finish a night with 6 customers or more, and burn nothing"], ["fast", "Hot off the Truck", "hand out 10 bags fast enough for the full tip"], ["both", "Two Ears", "have food ready in both baskets at the same time"],
  ["usual", "The Usual", "remember a regular's usual without asking again"], ["raccoon", "Shoo", "scare off the raccoon"], ["friend", "Regular Friend", "finish the story of one of the regulars"], ["party", "Night of the Owl", "finish all five stories, and see who comes"],
  ["places", "All Over Town", "park in every place"], ["menu", "Full Menu", "have everything on the menu"], ["served50", "Fifty Bags", "hand out 50 bags"], ["served250", "The Whole Town", "hand out 250 bags"], ["helper", "Sleep Tight", "let Pip run the truck, and collect the pay"], ["rich", "Cash Box", "have 500 dollars at once"]
];
var RANKS = [[0, "Dishwasher"], [5, "Fry Cook"], [20, "Window Boss"], [50, "Night Chef"], [120, "Captain of the Night"], [250, "Legend of the Night Owl"]];
// What Pip says about each order while you are away. {who} and {food} are filled in.
var AWAY = ["{who} came by for {food}.", "{who} had {food}, and left a tip.", "{food} for {who}. All done!", "{who} asked where you were, and took {food}."];
return { ROLES: ROLES, PIPER_VOICES: PIPER_VOICES, FOODS: FOODS, NUMBER: NUMBER, REGULARS: REGULARS, PARTY: PARTY, STRANGERS: STRANGERS, PLACES: PLACES, WEATHER: WEATHER, SHOP: SHOP, BADGES: BADGES, RANKS: RANKS, AWAY: AWAY };
})();
if (typeof module !== "undefined") module.exports = NOD;
