/* Graduate stories. Add a story only when the graduate has given written consent to publish it.
   Collect full answers through the University Microsoft Form and publish only these fields.
   Name and photo show only when the graduate ticked that consent: set showName / showPhoto to true.
   name is the first name, or the full name if they consented to that. Photos go in img/stories/.
   Each story: {consent:true, course:'Sport and Exercise Science', year:'2022', line:'perf',
     name:'', showName:false, photo:'', showPhoto:false,
     role:'', employer:'', location:'', quote:'', electives:[''], route:[''], tip:''}
   line is one of: perf, analysis, clinical, therapy, community, teach, coach, psych, business, fitness, research, wider */
window.STORIES = [];
/* Link to the graduate story consent form, once it exists. Leave empty to hide the button. */
window.STORY_FORM_URL = '';
/* The public address of the site, used for the QR code and the Game Plan card. Leave empty to use the current page address. */
window.SITE_URL = '';
