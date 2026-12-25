import json
# (id, name, category, priority, domains, url, howTo)
S = [
# money
("venmo","Venmo","Money","money",["venmo.com"],"https://account.venmo.com/settings/profile","Settings > Profile > Email."),
("cashapp","Cash App","Money","money",["cash.app","squarecash.com"],"https://cash.app/help/us/en-us/3127-update-email-or-phone-number","In the app: Profile > Personal > add a new email, then remove the old one."),
("paypal","PayPal","Money","money",["paypal.com"],"https://www.paypal.com/myaccount/settings/","Settings > Account > Email > add new, make it primary."),
("zelle","Zelle","Money","money",["zellepay.com"],"https://www.zellepay.com/support","Zelle is usually set up through your bank. Update the email in your bank's Zelle settings."),
("chase","Chase","Money","money",["chase.com"],"https://www.chase.com/","Sign in > Profile & settings > Personal details > Email."),
("bofa","Bank of America","Money","money",["bankofamerica.com","ealerts.bankofamerica.com"],"https://www.bankofamerica.com/","Sign in > Profile & Settings > Contact information."),
("wellsfargo","Wells Fargo","Money","money",["wellsfargo.com"],"https://www.wellsfargo.com/","Sign in > Security and Profile > Contact information."),
("capitalone","Capital One","Money","money",["capitalone.com","notification.capitalone.com"],"https://www.capitalone.com/","Sign in > Profile > Email."),
("discover","Discover","Money","money",["discover.com","service.discover.com"],"https://www.discover.com/","Sign in > Profile > Email address."),
("amex","American Express","Money","money",["americanexpress.com","aexp.com","welcome.americanexpress.com"],"https://www.americanexpress.com/","Sign in > Account Services > Profile & Preferences."),
("citi","Citi","Money","money",["citi.com","citibank.com"],"https://www.citi.com/","Sign in > Profile > Contact information."),
("campusfederal","Campus Federal Credit Union","Money","money",["campusfederal.org"],"https://www.campusfederal.org/","Sign in to online banking > Settings > Contact info."),
("navyfederal","Navy Federal Credit Union","Money","money",["navyfederal.org"],"https://www.navyfederal.org/","Sign in > Profile > Contact information."),
("robinhood","Robinhood","Money","money",["robinhood.com"],"https://robinhood.com/account/settings","Account > Settings > Personal information > Email."),
("studentaid","Federal Student Aid (StudentAid.gov)","Money","money",["studentaid.gov","ed.gov"],"https://studentaid.gov/settings","Sign in > Settings > Profile > Email. Your loan servicer has its own account too."),
("salliemae","Sallie Mae","Money","money",["salliemae.com"],"https://www.salliemae.com/","Sign in > Profile > Contact information."),
("nelnet","Nelnet","Money","money",["nelnet.com","nelnet.net"],"https://nelnet.studentaid.gov/","Sign in > Profile > Email."),
("mohela","MOHELA","Money","money",["mohela.com"],"https://mohela.studentaid.gov/","Sign in > Profile > Email."),
("creditkarma","Credit Karma","Money","money",["creditkarma.com"],"https://www.creditkarma.com/","Profile & settings > Email."),
# student-verified / student pricing
("spotify","Spotify","Music & video","student",["spotify.com"],"https://www.spotify.com/account/profile/","Account > Edit profile > Email. Premium Student is verified separately (SheerID)."),
("amazon","Amazon (Prime Student)","Shopping","student",["amazon.com","amazon.ca"],"https://www.amazon.com/ax/account/manage","Your Account > Login & security > Email > Edit. Also check Prime Student's graduation date."),
("apple","Apple Account (Apple Music Student)","Tech","student",["apple.com","email.apple.com","id.apple.com","insideapple.apple.com"],"https://account.apple.com/","Sign-In and Security > Email & Phone Numbers. If an @lsu.edu address is your Apple Account ID, change it."),
("github","GitHub (Student Developer Pack)","Tech","student",["github.com"],"https://github.com/settings/emails","Settings > Emails > add a personal email, verify it, set it as primary."),
("unidays","UNiDAYS","Student discounts","student",["myunidays.com","unidays.com"],"https://www.myunidays.com/US/en-US","Account settings > Email."),
("sheerid","SheerID verifications","Student discounts","student",["sheerid.com"],"https://www.sheerid.com/shoppers/","SheerID doesn't keep a login. These emails show which brands verified you as a student (often Spotify, YouTube, Amazon)."),
("youtube","YouTube / YouTube Premium Student","Music & video","student",["youtube.com"],"https://myaccount.google.com/email","YouTube uses your Google Account. Change the Google Account email, or move to a personal Google Account."),
("adobe","Adobe","Creative","student",["adobe.com","mail.adobe.com","email.adobe.com"],"https://account.adobe.com/profile","account.adobe.com > Profile > Email. Download Adobe cloud files first."),
("microsoft","Microsoft account / Microsoft 365","Tech","student",["microsoft.com","email.microsoft.com","accountprotection.microsoft.com","microsoftonline.com"],"https://account.microsoft.com/profile","Personal Microsoft accounts: Your info > Edit account info. Your school account itself can't be moved."),
("notion","Notion","Productivity","student",["notion.so","mail.notion.so","makenotion.com","notion.com"],"https://www.notion.com/help/account-settings","Settings > My account > Email > Change email."),
("canva","Canva","Creative","student",["canva.com","engage.canva.com"],"https://www.canva.com/settings/your-account","Settings > Your account > Email address."),
("grammarly","Grammarly","Productivity","student",["grammarly.com"],"https://account.grammarly.com/","Account > Profile > Email."),
("chegg","Chegg","School tools","student",["chegg.com"],"https://www.chegg.com/my/account","My account > Profile > Email."),
("quizlet","Quizlet","School tools","student",["quizlet.com"],"https://quizlet.com/settings","Settings > Account > Email."),
("mathworks","MathWorks (MATLAB)","School tools","student",["mathworks.com"],"https://www.mathworks.com/mwaccount/","MathWorks account > Profile > Email. Your school MATLAB license ends, but the account can stay."),
("figma","Figma (Education)","Creative","student",["figma.com"],"https://www.figma.com/settings","Settings > Account > Change email."),
("jetbrains","JetBrains (Student License)","Tech","student",["jetbrains.com"],"https://account.jetbrains.com/profile-details","Profile > Email."),
("hulu","Hulu","Music & video","student",["hulu.com","hulumail.com"],"https://secure.hulu.com/account","Account > Profile > Email. Spotify Student once bundled Hulu."),
# careers
("linkedin","LinkedIn","Careers","normal",["linkedin.com"],"https://www.linkedin.com/mypreferences/d/manage-email-addresses","Settings > Sign in & security > Email addresses."),
("handshake","Handshake","Careers","normal",["joinhandshake.com","mail.joinhandshake.com"],"https://app.joinhandshake.com/","Account settings > Email. Handshake can keep alumni accounts; add a personal email."),
("indeed","Indeed","Careers","normal",["indeed.com"],"https://secure.indeed.com/settings/account","Account settings > Email."),
# google
("google","Google Account","Tech","normal",["google.com","accounts.google.com"],"https://myaccount.google.com/email","Personal info > Email. Accounts created with a school email can change the address."),
# school tools
("pearson","Pearson (Mastering / MyLab)","School tools","normal",["pearson.com","pearsoned.com"],"https://www.pearson.com/en-us/support.html","Pearson account > Account settings > Email."),
("mheducation","McGraw Hill (Connect)","School tools","normal",["mheducation.com","mcgraw-hill.com"],"https://www.mheducation.com/","Account > Profile > Email."),
("cengage","Cengage","School tools","normal",["cengage.com"],"https://account.cengage.com/","Account > Profile > Email."),
("zoom","Zoom","Productivity","normal",["zoom.us","zoom.com"],"https://zoom.us/profile","Profile > Sign-In Email > Edit. School-managed Zoom accounts may not allow it."),
("slack","Slack","Productivity","normal",["slack.com","slackhq.com"],"https://slack.com/account/settings","Account settings > Email address."),
("dropbox","Dropbox","Productivity","normal",["dropbox.com","dropboxmail.com"],"https://www.dropbox.com/account","Settings > General > Personal email."),
("duolingo","Duolingo","Productivity","normal",["duolingo.com"],"https://www.duolingo.com/settings/account","Settings > Profile > Email."),
("openai","ChatGPT / OpenAI","Tech","normal",["openai.com","tm.openai.com","email.openai.com"],"https://help.openai.com/","Settings > Account. Changing the email may not be possible for every account. Check OpenAI's help center."),
("groupme","GroupMe","Social","normal",["groupme.com"],"https://web.groupme.com/","Profile > Edit > Email."),
# social
("discord","Discord","Social","normal",["discord.com","discordapp.com"],"https://support.discord.com/hc/en-us/articles/225999527","User Settings > My Account > Email > Edit."),
("instagram","Instagram","Social","normal",["instagram.com","mail.instagram.com"],"https://accountscenter.instagram.com/personal_info/contact_points/","Accounts Center > Personal details > Contact info."),
("facebook","Facebook","Social","normal",["facebookmail.com","facebook.com"],"https://accountscenter.facebook.com/personal_info/contact_points/","Accounts Center > Personal details > Contact info."),
("tiktok","TikTok","Social","normal",["tiktok.com","account.tiktok.com"],"https://support.tiktok.com/en/account-and-privacy/account-information/change-email","Profile > Settings > Account > Account information > Email."),
("snapchat","Snapchat","Social","normal",["snapchat.com"],"https://accounts.snapchat.com/","accounts.snapchat.com or in-app Settings > Email."),
("x","X (Twitter)","Social","normal",["x.com","twitter.com"],"https://x.com/settings/email","Settings > Your account > Account information > Email."),
("reddit","Reddit","Social","normal",["reddit.com","redditmail.com"],"https://www.reddit.com/settings/account","Settings > Account > Email."),
("pinterest","Pinterest","Social","normal",["pinterest.com"],"https://www.pinterest.com/settings/account-settings","Settings > Account management > Email."),
# rides & food
("uber","Uber / Uber Eats","Rides & food","normal",["uber.com"],"https://account.uber.com/","Manage account > Personal info > Email."),
("lyft","Lyft","Rides & food","normal",["lyft.com","lyftmail.com"],"https://www.lyft.com/","In the app: Menu > Profile > Email."),
("doordash","DoorDash","Rides & food","normal",["doordash.com"],"https://www.doordash.com/consumer/edit_profile/","Account > Profile > Email."),
("grubhub","Grubhub","Rides & food","normal",["grubhub.com"],"https://www.grubhub.com/account/profile","Account > Profile > Email."),
("starbucks","Starbucks","Rides & food","normal",["starbucks.com","e.starbucks.com"],"https://www.starbucks.com/account/personal","Account > Personal info > Email."),
# entertainment
("netflix","Netflix","Music & video","normal",["netflix.com","mailer.netflix.com"],"https://www.netflix.com/account","Account > Membership > Change account email."),
("disneyplus","Disney+","Music & video","normal",["disneyplus.com","mail.disneyplus.com"],"https://www.disneyplus.com/account","Account > Change email."),
("steam","Steam","Gaming","normal",["steampowered.com","steamcommunity.com"],"https://store.steampowered.com/account/","Account details > Contact info > Change email."),
("epic","Epic Games","Gaming","normal",["epicgames.com","accts.epicgames.com"],"https://www.epicgames.com/account/personal","Account > Account settings > Email."),
("playstation","PlayStation Network","Gaming","normal",["playstation.com","sonyentertainmentnetwork.com"],"https://www.playstation.com/en-us/support/account/","Account management > Sign-in ID (email)."),
("ticketmaster","Ticketmaster","Tickets & travel","normal",["ticketmaster.com","livenation.com","email.ticketmaster.com"],"https://my.ticketmaster.com/settings","My account > Profile > Email."),
("stubhub","StubHub","Tickets & travel","normal",["stubhub.com"],"https://www.stubhub.com/","My Hub > Profile > Email."),
("seatgeek","SeatGeek","Tickets & travel","normal",["seatgeek.com"],"https://seatgeek.com/account","Account > Email."),
("airbnb","Airbnb","Tickets & travel","normal",["airbnb.com"],"https://www.airbnb.com/account-settings/personal-info","Account > Personal info > Email address."),
("southwest","Southwest Airlines","Tickets & travel","normal",["southwest.com","luv.southwest.com","ifly.southwest.com"],"https://www.southwest.com/loyalty/myaccount/","My Account > Personal information > Email."),
("delta","Delta Air Lines","Tickets & travel","normal",["delta.com","t.delta.com","e.delta.com"],"https://www.delta.com/myprofile/personal-details","Profile > Contact info > Email."),
("american","American Airlines","Tickets & travel","normal",["aa.com","info.email.aa.com","aadvantage.com"],"https://www.aa.com/","AAdvantage > Your account > Profile > Email."),
("united","United Airlines","Tickets & travel","normal",["united.com","news.united.com"],"https://www.united.com/en/us/myunited/profile","MileagePlus > Profile > Contact info."),
("spirit","Spirit Airlines","Tickets & travel","normal",["spirit.com","fly.spirit.com","save.spirit.com"],"https://www.spirit.com/","Free Spirit account > Profile > Email."),
("expedia","Expedia","Tickets & travel","normal",["expedia.com","expediamail.com"],"https://www.expedia.com/user/account","Account > Profile > Email."),
("walmart","Walmart","Shopping","normal",["walmart.com"],"https://www.walmart.com/account/profile","Account > Personal info > Email."),
("target","Target","Shopping","normal",["target.com","em.target.com"],"https://www.target.com/account","Account > Personal info > Email."),
("ebay","eBay","Shopping","normal",["ebay.com"],"https://accountsettings.ebay.com/profile","Account settings > Personal info > Email."),
("shein","SHEIN","Shopping","normal",["shein.com","sheinemail.com"],"https://us.shein.com/user/account_setting","Account settings > Email."),
]
HOMEPAGE={'chase','bofa','wellsfargo','capitalone','discover','amex','citi','campusfederal','navyfederal','salliemae','mheducation','lyft','spirit','stubhub','creditkarma','aa','american','unidays','pinterest','zelle','groupme','playstation','pearson','openai','handshake'}
BLOCKED={'facebook','ticketmaster','nelnet','quizlet','seatgeek','indeed','ebay','slack','discord','chegg','epic','mathworks','expedia','united','walmart','playstation'}
STATUS={}
for k in HOMEPAGE: STATUS[k]='general-page'
for k in BLOCKED: STATUS[k]='not-checked-site-blocks-bots'
out=[]
for i,n,c,p,d,u,h in S:
    out.append(dict(id=i,name=n,category=c,priority=p,domains=d,changeEmailUrl=u,howTo=h,linkCheck=STATUS.get(i,'reached')))
cues = {
 "signup": ["welcome to","welcome,","thanks for signing up","thank you for signing up","thanks for joining","your new account","account created","account has been created","get started with","activate your account","you're in","you’re in"],
 "verify": ["verify your email","verify your e-mail","confirm your email","confirm your e-mail","confirm your account","verification code","verify your account","email verification","confirm your registration","one-time code","security code","your code is"],
 "password": ["reset your password","password reset","password change","password was changed","forgot your password","new sign-in","new login","sign-in attempt","login attempt"],
 "receipt": ["receipt","your order","order confirmation","payment received","your payment","invoice","subscription","renewal","your trial","membership","billing"],
 "student": ["student","unidays","sheerid","verified as a student","student discount","re-verify","reverify","graduat"]
}
json.dump({"version":1,"lastReviewed":"2026-10-28","cues":cues,"services":out},open('data/services.json','w'),indent=1,ensure_ascii=False)
print(len(out))
