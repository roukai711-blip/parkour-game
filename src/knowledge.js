// Neon Rooftops: general-knowledge questions, for ages 8 to 10.
// Each one has the right answer first, then two wrong answers.
// (The game shuffles the order of the buttons, so the right answer isn't always first.)
//
// To add a question, copy a line and change the words. Keep answers short, so they
// fit on the buttons.

const KNOWLEDGE_QUESTIONS = [
  // ----- Space -----
  { topic: 'Space', q: 'What is the biggest planet in our solar system?', a: ['Jupiter', 'Saturn', 'Earth'] },
  { topic: 'Space', q: 'Which planet is called the Red Planet?', a: ['Mars', 'Venus', 'Mercury'] },
  { topic: 'Space', q: 'What is the closest star to Earth?', a: ['The Sun', 'The North Star', 'Sirius'] },
  { topic: 'Space', q: 'How many planets are in our solar system?', a: ['8', '9', '7'] },
  { topic: 'Space', q: 'Which planet is closest to the Sun?', a: ['Mercury', 'Venus', 'Mars'] },
  { topic: 'Space', q: 'What do we call a group of stars that makes a picture in the sky?', a: ['A constellation', 'A galaxy', 'A comet'] },
  { topic: 'Space', q: 'Which planet is famous for its big, bright rings?', a: ['Saturn', 'Mars', 'Mercury'] },
  { topic: 'Space', q: 'What is the name of our galaxy?', a: ['The Milky Way', 'Andromeda', 'The Big Dipper'] },
  { topic: 'Space', q: 'Who was the first person to walk on the Moon?', a: ['Neil Armstrong', 'Yuri Gagarin', 'Buzz Lightyear'] },
  { topic: 'Space', q: 'How long does it take Earth to travel once around the Sun?', a: ['About a year', 'About a month', 'About a day'] },

  // ----- Animals -----
  { topic: 'Animals', q: 'What is the biggest animal that has ever lived?', a: ['The blue whale', 'The elephant', 'T. rex'] },
  { topic: 'Animals', q: 'What is the fastest land animal?', a: ['The cheetah', 'The lion', 'The horse'] },
  { topic: 'Animals', q: 'How many legs does a spider have?', a: ['8', '6', '10'] },
  { topic: 'Animals', q: 'How many legs does an insect have?', a: ['6', '8', '4'] },
  { topic: 'Animals', q: 'What is a baby kangaroo called?', a: ['A joey', 'A cub', 'A foal'] },
  { topic: 'Animals', q: 'What is the tallest animal in the world?', a: ['The giraffe', 'The elephant', 'The ostrich'] },
  { topic: 'Animals', q: 'What does a caterpillar turn into?', a: ['A butterfly or moth', 'A beetle', 'A grasshopper'] },
  { topic: 'Animals', q: 'Which of these animals is a mammal?', a: ['The dolphin', 'The shark', 'The octopus'] },
  { topic: 'Animals', q: 'What sweet food do bees make?', a: ['Honey', 'Jam', 'Chocolate'] },
  { topic: 'Animals', q: 'Which of these birds cannot fly?', a: ['The penguin', 'The eagle', 'The parrot'] },
  { topic: 'Animals', q: 'Where do polar bears live in the wild?', a: ['The Arctic', 'Antarctica', 'The Sahara'] },
  { topic: 'Animals', q: 'What is a group of lions called?', a: ['A pride', 'A pack', 'A flock'] },
  { topic: 'Animals', q: 'How many hearts does an octopus have?', a: ['3', '1', '2'] },
  { topic: 'Animals', q: 'Which lizard is famous for changing colour?', a: ['The chameleon', 'The iguana', 'The Komodo dragon'] },
  { topic: 'Animals', q: 'What is a baby frog called before it grows legs?', a: ['A tadpole', 'A kitten', 'A chick'] },

  // ----- Our planet -----
  { topic: 'Geography', q: 'What is the biggest ocean on Earth?', a: ['The Pacific', 'The Atlantic', 'The Indian'] },
  { topic: 'Geography', q: 'Which is the biggest continent?', a: ['Asia', 'Africa', 'Europe'] },
  { topic: 'Geography', q: 'How many continents are there?', a: ['7', '5', '9'] },
  { topic: 'Geography', q: 'What is the capital city of France?', a: ['Paris', 'Rome', 'Madrid'] },
  { topic: 'Geography', q: 'What is the longest river in Africa?', a: ['The Nile', 'The Congo', 'The Zambezi'] },
  { topic: 'Geography', q: 'What is the highest mountain in the world?', a: ['Mount Everest', 'Kilimanjaro', 'Mont Blanc'] },
  { topic: 'Geography', q: 'What is the biggest hot desert in the world?', a: ['The Sahara', 'The Gobi', 'The Kalahari'] },
  { topic: 'Geography', q: 'Which country is shaped like a boot?', a: ['Italy', 'Spain', 'Greece'] },
  { topic: 'Geography', q: 'What is the capital city of Japan?', a: ['Tokyo', 'Beijing', 'Seoul'] },
  { topic: 'Geography', q: 'Which is the coldest continent?', a: ['Antarctica', 'Europe', 'Asia'] },
  { topic: 'Geography', q: 'In which country are the Pyramids of Giza?', a: ['Egypt', 'Mexico', 'India'] },
  { topic: 'Geography', q: 'What is the capital city of Australia?', a: ['Canberra', 'Sydney', 'Melbourne'] },

  // ----- Science and nature -----
  { topic: 'Science', q: 'Which gas do plants take in from the air to make their food?', a: ['Carbon dioxide', 'Oxygen', 'Helium'] },
  { topic: 'Science', q: 'What does water turn into when it freezes?', a: ['Ice', 'Steam', 'Sand'] },
  { topic: 'Science', q: 'At what temperature does water freeze?', a: ['0 °C', '10 °C', '100 °C'] },
  { topic: 'Science', q: 'What do we call animals that eat only plants?', a: ['Herbivores', 'Carnivores', 'Omnivores'] },
  { topic: 'Science', q: 'What pulls things down towards the ground?', a: ['Gravity', 'Magnets', 'Wind'] },
  { topic: 'Science', q: 'What is the hardest natural material?', a: ['Diamond', 'Gold', 'Iron'] },
  { topic: 'Science', q: 'What does a thermometer measure?', a: ['Temperature', 'Weight', 'Time'] },
  { topic: 'Science', q: 'Which part of a plant takes in water from the soil?', a: ['The roots', 'The petals', 'The leaves'] },
  { topic: 'Science', q: 'What do we call a scientist who studies dinosaur fossils?', a: ['A palaeontologist', 'An astronaut', 'A vet'] },
  { topic: 'Science', q: 'Which gas do we need to breathe in to stay alive?', a: ['Oxygen', 'Helium', 'Carbon dioxide'] },
  { topic: 'Science', q: 'In which direction does the Sun rise?', a: ['The east', 'The west', 'The north'] },
  { topic: 'Science', q: 'Which of these is a liquid at room temperature?', a: ['Water', 'Ice', 'Wood'] },
  { topic: 'Science', q: 'What do magnets pull towards them?', a: ['Some metals', 'Wood', 'Plastic'] },

  // ----- The human body -----
  { topic: 'Body', q: 'How many bones are in an adult human body?', a: ['206', '106', '306'] },
  { topic: 'Body', q: 'Which organ pumps blood around your body?', a: ['The heart', 'The lungs', 'The stomach'] },
  { topic: 'Body', q: 'What is the biggest organ of the human body?', a: ['The skin', 'The heart', 'The brain'] },
  { topic: 'Body', q: 'How many baby teeth do children usually have?', a: ['20', '32', '12'] },
  { topic: 'Body', q: 'Which part of your body do you use to smell?', a: ['Your nose', 'Your ears', 'Your elbows'] },
  { topic: 'Body', q: 'What do your lungs help you do?', a: ['Breathe', 'See', 'Hear'] },

  // ----- Everyday knowledge -----
  { topic: 'Everyday', q: 'How many days are in a leap year?', a: ['366', '365', '364'] },
  { topic: 'Everyday', q: 'How many sides does a hexagon have?', a: ['6', '8', '5'] },
  { topic: 'Everyday', q: 'Which three colours of paint can be mixed to make most other colours?', a: ['Red, yellow, blue', 'Pink, green, grey', 'Black, white, brown'] },
  { topic: 'Everyday', q: 'How many minutes are in an hour?', a: ['60', '100', '30'] },
  { topic: 'Everyday', q: 'Which instrument has black and white keys?', a: ['The piano', 'The violin', 'The drum'] },

  // ----- History -----
  { topic: 'History', q: 'What did the Romans build to carry water to their cities?', a: ['Aqueducts', 'Pyramids', 'Castles'] },
  { topic: 'History', q: 'Which famous ship sank in 1912 after hitting an iceberg?', a: ['Titanic', 'Mayflower', 'Victory'] },
  { topic: 'History', q: 'What is the name of the very long wall built in China?', a: ['The Great Wall', 'The Berlin Wall', 'The Red Wall'] },
  { topic: 'History', q: 'Who were the famous sea raiders from Scandinavia?', a: ['The Vikings', 'The Romans', 'The Aztecs'] },
  { topic: 'History', q: 'What did knights wear to protect themselves in battle?', a: ['Armour', 'Wetsuits', 'Raincoats'] },
  { topic: 'History', q: 'Which scientist is famous for an apple and the idea of gravity?', a: ['Isaac Newton', 'Albert Einstein', 'Charles Darwin'] },
  { topic: 'History', q: 'In which country did the Olympic Games begin, long ago?', a: ['Greece', 'Italy', 'China'] },
  { topic: 'History', q: 'Which famous queen ruled Egypt over 2,000 years ago?', a: ['Cleopatra', 'Elizabeth', 'Victoria'] },
  { topic: 'History', q: 'What did people in ancient Egypt write on before paper was invented?', a: ['Papyrus', 'Plastic', 'Glass'] },
  { topic: 'History', q: 'What were the giant reptiles that lived millions of years ago?', a: ['Dinosaurs', 'Dragons', 'Unicorns'] },

  // ----- Art and music -----
  { topic: 'Art & Music', q: 'Who painted the Mona Lisa?', a: ['Leonardo da Vinci', 'Vincent van Gogh', 'Pablo Picasso'] },
  { topic: 'Art & Music', q: 'How many strings does a normal guitar have?', a: ['6', '4', '12'] },
  { topic: 'Art & Music', q: 'Which of these instruments do you blow into?', a: ['Flute', 'Drum', 'Violin'] },
  { topic: 'Art & Music', q: 'What is the person who leads an orchestra called?', a: ['Conductor', 'Captain', 'Driver'] },
  { topic: 'Art & Music', q: 'Which colour do you get by mixing blue and yellow paint?', a: ['Green', 'Purple', 'Orange'] },
  { topic: 'Art & Music', q: 'Which colour do you get by mixing red and white paint?', a: ['Pink', 'Brown', 'Grey'] },
  { topic: 'Art & Music', q: 'How many lines are on a music stave?', a: ['5', '4', '7'] },
  { topic: 'Art & Music', q: 'Which instrument do you hit with sticks?', a: ['Drum', 'Trumpet', 'Recorder'] },

  // ----- Food -----
  { topic: 'Food', q: 'Which fruit is long, yellow and curved?', a: ['Banana', 'Apple', 'Grape'] },
  { topic: 'Food', q: 'What is the main ingredient in guacamole?', a: ['Avocado', 'Tomato', 'Potato'] },
  { topic: 'Food', q: 'Which of these foods is made from milk?', a: ['Cheese', 'Bread', 'Rice'] },
  { topic: 'Food', q: 'What sweet liquid do bees collect from flowers?', a: ['Nectar', 'Juice', 'Syrup'] },
  { topic: 'Food', q: 'Which country does pizza come from?', a: ['Italy', 'France', 'Mexico'] },
  { topic: 'Food', q: 'Which orange vegetable grows under the ground?', a: ['Carrot', 'Broccoli', 'Pea'] },
  { topic: 'Food', q: 'Most bread is made from flour made of which grain?', a: ['Wheat', 'Rice', 'Oats'] },
  { topic: 'Food', q: 'Which fruit has its seeds on the outside?', a: ['Strawberry', 'Orange', 'Cherry'] },

  // ----- Sport -----
  { topic: 'Sport', q: 'How many players does a football team have on the pitch?', a: ['11', '9', '15'] },
  { topic: 'Sport', q: 'In which sport do you score a try?', a: ['Rugby', 'Tennis', 'Golf'] },
  { topic: 'Sport', q: 'How often are the Summer Olympic Games held?', a: ['Every 4 years', 'Every year', 'Every 10 years'] },
  { topic: 'Sport', q: 'Which sport is played with a racket and a shuttlecock?', a: ['Badminton', 'Cricket', 'Hockey'] },
  { topic: 'Sport', q: 'How many rings are on the Olympic flag?', a: ['5', '4', '6'] },
  { topic: 'Sport', q: 'In which sport do players try to get a hole in one?', a: ['Golf', 'Bowling', 'Snooker'] },
  { topic: 'Sport', q: 'Which sport is played at Wimbledon?', a: ['Tennis', 'Swimming', 'Football'] },
  { topic: 'Sport', q: 'Which swimming stroke do you swim lying on your back?', a: ['Backstroke', 'Breaststroke', 'Butterfly'] },

  // ----- Words and stories -----
  { topic: 'Words', q: 'What is the opposite of "ancient"?', a: ['Modern', 'Old', 'Huge'] },
  { topic: 'Words', q: 'Which word means the same as "happy"?', a: ['Cheerful', 'Angry', 'Sleepy'] },
  { topic: 'Words', q: 'How many letters are in the English alphabet?', a: ['26', '24', '28'] },
  { topic: 'Words', q: 'Which of these words is a verb (a doing word)?', a: ['Jump', 'Blue', 'Table'] },
  { topic: 'Words', q: 'Which of these words is a noun (a naming word)?', a: ['Castle', 'Quickly', 'Shiny'] },
  { topic: 'Words', q: 'Who wrote the Harry Potter books?', a: ['J.K. Rowling', 'Roald Dahl', 'Enid Blyton'] },
  { topic: 'Words', q: 'In the fairy tale, what did Jack climb to reach the giant?', a: ['A beanstalk', 'A tower', 'A mountain'] },
  { topic: 'Words', q: 'How many vowels are in the English alphabet?', a: ['5', '3', '7'] },
  { topic: 'Words', q: 'What is the plural of "mouse"?', a: ['Mice', 'Mouses', 'Meese'] },

  // ----- Nature and weather -----
  { topic: 'Nature', q: 'What do we call little balls of ice that fall from the sky?', a: ['Hail', 'Fog', 'Dew'] },
  { topic: 'Nature', q: 'What can you see in the sky when sunlight shines through rain?', a: ['A rainbow', 'A comet', 'An eclipse'] },
  { topic: 'Nature', q: 'How many colours are in a rainbow?', a: ['7', '5', '10'] },
  { topic: 'Nature', q: 'What is a very strong, spinning windstorm called?', a: ['Tornado', 'Drizzle', 'Breeze'] },
  { topic: 'Nature', q: 'Which season comes after winter?', a: ['Spring', 'Summer', 'Autumn'] },
  { topic: 'Nature', q: 'What do many trees lose in autumn?', a: ['Their leaves', 'Their roots', 'Their bark'] },
  { topic: 'Nature', q: 'What do we call a mountain that can erupt with lava?', a: ['A volcano', 'A glacier', 'A canyon'] },
  { topic: 'Nature', q: 'What is a baby cat called?', a: ['Kitten', 'Puppy', 'Foal'] },
  { topic: 'Nature', q: 'What makes plants green?', a: ['Chlorophyll', 'Sugar', 'Salt'] },

  // ----- More geography -----
  { topic: 'Geography', q: 'Which ocean lies between Europe and America?', a: ['Atlantic', 'Indian', 'Arctic'] },
  { topic: 'Geography', q: 'What is the capital city of Italy?', a: ['Rome', 'Milan', 'Venice'] },
  { topic: 'Geography', q: 'What is the capital city of Spain?', a: ['Madrid', 'Barcelona', 'Seville'] },
  { topic: 'Geography', q: 'Which country has a red maple leaf on its flag?', a: ['Canada', 'Japan', 'Brazil'] },
  { topic: 'Geography', q: 'In which country is the city of New York?', a: ['The USA', 'Canada', 'England'] },

  // ----- Technology -----
  { topic: 'Technology', q: 'What do we call a machine that can be programmed to do jobs?', a: ['A robot', 'A bicycle', 'A kettle'] },
  { topic: 'Technology', q: 'What does a computer mouse help you do?', a: ['Point and click', 'Make phone calls', 'Print photos'] },
  { topic: 'Technology', q: 'What links computers all around the world?', a: ['The internet', 'The radio', 'The post'] },
  { topic: 'Technology', q: 'Which of these needs electricity to work?', a: ['A fridge', 'A bicycle', 'A kite'] },
  { topic: 'Technology', q: 'What did the Wright brothers build and fly in 1903?', a: ['An aeroplane', 'A rocket', 'A car'] },
];

// Let Node.js (used for the tests) load this file too. Browsers ignore this.
if (typeof module !== 'undefined') {
  module.exports = { KNOWLEDGE_QUESTIONS };
}
