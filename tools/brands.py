"""Fictional brand ecosystem. Real shop names are only used to pick a parody; they never reach the game data."""
import re
from geo import hsh

AM = {'restaurant', 'cafe', 'fast_food', 'bank', 'bar', 'pub', 'ice_cream', 'pharmacy', 'post_office', 'cinema', 'theatre', 'fuel', 'clinic', 'dentist', 'doctors', 'library'}


def cat(t):
    a, s = t.get('amenity'), t.get('shop')
    if a == 'cafe' or s in ('coffee', 'tea'): return 'cafe'
    if a in ('restaurant', 'fast_food'): return 'food'
    if a == 'ice_cream' or s in ('pastry', 'bakery', 'confectionery', 'chocolate'): return 'sweets'
    if a in ('bar', 'pub'): return 'bar'
    if a == 'bank': return 'bank'
    if s in ('convenience', 'supermarket', 'alcohol', 'cannabis', 'e-cigarette', 'greengrocer') or a == 'fuel': return 'grocery'
    if s in ('clothes', 'shoes', 'jewelry', 'boutique', 'fashion_accessories', 'bag', 'sports', 'optician', 'second_hand', 'outdoor'): return 'clothes'
    if s in ('hairdresser', 'beauty', 'massage', 'tattoo', 'cosmetics', 'nails'): return 'beauty'
    if s in ('books', 'copyshop', 'gift', 'stationery', 'art', 'games', 'toys', 'music', 'video'): return 'books'
    if s in ('bicycle', 'car_repair', 'car', 'tyres'): return 'wheels'
    if s in ('mobile_phone', 'electronics', 'computer'): return 'tech'
    if t.get('leisure') == 'fitness_centre': return 'gym'
    return 'service'


KNOWN = {'starbucks': 'Bean There', 'chipotle': 'Guacward', 'mcdonald': "McDawgal's", 'subway': 'Sub Optimal', 'qfc': 'Quality-ish Foods', 'safeway': 'Probablysafe', 'trader joe': "Trader Moe's", 'target': 'Bullsigh', 'apple': 'Pomme', 'amazon': 'Rainforest', 'bank of america': 'Bank of Somewhere', 'chase': 'Chaste Bank', 'wells fargo': 'Wells Forgot', 'u.s. bank': 'U.S.ish Bank', 'us bank': 'U.S.ish Bank', 'shake shack': 'Shiver Shed', 'raising cane': "Raisin Keynes'", '7-eleven': 'Six-Twelve', 'seven market': 'Eight Market', 'circle k': 'Oval K', 'shell': 'Clam Fuel', 'panera': 'Pantera Bread', 'din tai fung': 'Din Tai Fun', 'pagliacci': 'Pulcinella Pizza', 'domino': 'Checkers Pizza', 'jimmy john': "Timmy Tom's", 'lululemon': 'Mumumelon', 'sephora': 'Amphora', 'tesla': 'Edison Motors', 'restoration hardware': 'Retaliation Hardware', 'rh': 'Retaliation Hardware', 'pottery barn': 'Crockery Shed', 'anthropologie': 'Sociologie', 'eddie bauer': 'Freddie Power', 'madewell': 'Made Okay', 'gap': 'The Gulf', 'banana republic': 'Plantain Democracy', 'h&m': 'Q&A', 'molly moon': "Holly Noon's", 'menchie': "Munchie's", 'fedex': 'FedUp Office', 'ups': 'OOPS Store', 'verizon': 'Horizontal', 't-mobile': 'Tea Mobile', 'at&t': 'AT&Tea', 'bartell': "Bartleby's", 'walgreens': 'Wallgreens', 'cvs': 'CV-Yes', 'warby': 'Wobbly Parker', 'university book store': 'The Book Dawg', 'thai tom': 'Thai Tim', 'aladdin': 'Jasmine Gyro', 'dick': "Rick's Drive-In", 'café allegro': 'Cafe Andante', 'cafe allegro': 'Cafe Andante', 'allegro': 'Cafe Andante', 'big time': 'Big Deal Brewery', 'blue moon': 'Purple Moon Tavern', 'five guys': 'Four Guys', 'mod pizza': 'ODD Pizza', 'veggie grill': 'Vegan Thrill', 'joe & the juice': 'Moe & the Spruce', 'aveda': 'Avocado', 'h mart': 'Aitch Mart', 'urban outfitters': 'Suburban Outfitters', 'buffalo exchange': 'Bison Barter', 'red light': 'Amber Light Vintage', 'crossroads': 'T-Junction Trading', 'scarecrow': 'Strawman Video', 'recycled cycles': 'Re-Re-Cycles', 'ivar': "Igor's", 'rudy': "Judy's Barbershop", 'cava': 'Guava', 'evergreens': 'Nevergreens', 'nasai': 'Nasigh Teriyaki', 'jack in the box': 'Jill Out of the Box', 'taco bell': 'Taco Gong', 'burger king': 'Burger Regent', 'bluemercury': 'Redmercury', 'crumbl': 'Cookie Rubl', 'insomnia': 'Melatonin Cookies', 'gong cha': 'Gong Cha-Cha', 'sharetea': 'Hoardtea', 'aritzia': 'Arizonia', 'allbirds': 'Somebirds', 'lovesac': 'Likesac', 'everlane': 'Neverlane', 'free people': 'Busy People', 'sur la table': 'Sous la Table', 'crate': 'Box & Bucket', 'kiehl': "Teal's", 'glossier': 'Matte-r', 'hot topic': 'Mild Subject'}
W1 = {'cafe': ['Drizzle', 'Overcast', 'Third Place', 'Midterm', 'Grey Sky', 'Puddle', 'Extra Shot', 'All-Nighter', 'Slow Pour', 'Mossy', 'Percolate'], 'food': ['Lucky', 'Golden', 'Rainy Day', 'Ave', 'Hungry Husky', 'Spicy', 'Smoky', 'Little', 'Happy', 'Big Steamy', 'Cedar', 'Midnight', 'Jade', 'Tasty', 'Salmon Run', 'Brooklyn Ave'], 'sweets': ['Sugar', 'Frosted', 'Sticky', 'Pink', 'Crumb'], 'bar': ['Soggy', 'Leaky', 'Thirsty', 'Purple'], 'bank': ['Umbrella', 'Evergreen-ish'], 'grocery': ['Corner', 'Ave', 'Quick', 'Night Owl', 'Dawg'], 'clothes': ['Flannel', 'Thread', 'Rainshell', 'Denim', 'Second Wind', 'Plaid', 'Cedar Lane', 'Loop', 'North Fork', 'Puffer', 'Anchor', 'Velvet'], 'beauty': ['Glow', 'Fringe', 'Sharp', 'Luna', 'Petal', 'Mirror'], 'books': ['Dog-Eared', 'Margin', 'Paper', 'Ink'], 'wheels': ['Spoke', 'Tread', 'Gearhead'], 'tech': ['Dongle', 'Signal', 'Pixel'], 'gym': ['Swole', 'Sweat', 'Iron Dawg'], 'service': ['Evergreen', 'Sound', 'Cascade', 'Emerald', 'Ravenna-ish', 'Harbor', 'Summit', 'Sunrise']}
W2 = {'cafe': ['Coffee', 'Roasters', 'Cafe', 'Espresso', 'Tea House'], 'food': ['Kitchen', 'Grill', 'Noodle House', 'Teriyaki', 'Pho', 'Tacos', 'Curry', 'Diner', 'Bowl', 'Bistro', 'Dumplings', 'BBQ'], 'sweets': ['Bakery', 'Scoops', 'Cookies', 'Donuts'], 'bar': ['Tavern', 'Taproom', 'Pub'], 'bank': ['Savings', 'Credit Union'], 'grocery': ['Mart', 'Market', 'Grocery'], 'clothes': ['Supply', 'Outfitters', 'Goods', '& Co.', 'Vintage'], 'beauty': ['Salon', 'Studio', 'Barbers'], 'books': ['Books', 'Press', 'Gifts'], 'wheels': ['Cycles', 'Motors'], 'tech': ['Wireless', 'Electronics'], 'gym': ['Fitness', 'Barbell'], 'service': ['Services', 'Clinic', 'Studio', 'Collective', 'Office']}


def brand(n, k, seen):
    l = n.lower()
    for a, b in KNOWN.items():
        if re.search(r'(^|\W)' + re.escape(a) + r"('|s|\W|$)", l): return b
    h = hsh(n); r = ''
    for i in range(60):
        r = W1[k][(h + i) % len(W1[k])] + ' ' + W2[k][(h // 97 + i * 7) % len(W2[k])]
        if r not in seen: break
    seen.add(r)
    return r
