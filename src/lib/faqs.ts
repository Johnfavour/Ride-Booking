export interface Faq {
  category: string;
  q: string;
  a: string;
}

export const FAQS: Faq[] = [
  { category: 'Account', q: 'Do I need an account to book a ride?', a: 'Yes. Choose Book a ride, create a free rider account, and you go straight to your dashboard. If you have been here before, sign in instead.' },
  { category: 'Account', q: 'Can I be a rider and a driver?', a: 'Each account is either a rider or a driver, chosen when you sign up. To do both, create a second account with a different email address.' },
  { category: 'Booking', q: 'How do I book a ride?', a: 'Choose Drive with RideIn, create a driver account with your details and your car, and you go straight to the driver dashboard.'},
  { category: 'Booking', q: 'Can I book a ride for someone else?', a: 'Yes. Enter their pickup point and add a note for the driver with their name and a contact detail.' },
  { category: 'Booking', q: 'How far ahead can I schedule a ride?', a: 'Rides must be booked at least 15 minutes ahead. Weather forecasts are available for trips up to five days away.' },
  { category: 'Fares', q: 'How is my fare calculated?', a: 'Your fare is a base amount for the ride type plus a per-kilometre charge for the estimated road distance. Busy hours (7 to 10 am and 4 to 8 pm) and late nights (10 pm to 5 am) add a small adjustment, shown as its own line before you confirm.' },
  { category: 'Fares', q: 'Is the estimate the final price?', a: 'It is an estimate based on the distance between your pickup and destination, adjusted for typical roads. The final fare can differ if your route changes.' },
  { category: 'Fares', q: 'Why does the same trip cost more at certain times?', a: 'Rush hours and late nights carry an adjustment. Choose an off-peak time on the schedule step to compare.' },
  { category: 'Changes', q: 'How do I change or cancel a ride?', a: 'Go to My rides, find the upcoming ride and choose Edit or Cancel ride. Past and cancelled rides can be rebooked with Book again.' },
  { category: 'Changes', q: 'I deleted a ride by mistake. Can I get it back?', a: 'Yes. Choose Undo in the notification that appears right after you delete it. It stays for a few seconds.' },
  { category: 'Weather', q: 'Why does RideIn show the weather?', a: 'So you can plan around it. You see the forecast at your pickup and destination for the time you booked, with a heads-up when rain is expected so you can allow extra time.' },
  { category: 'Weather', q: 'Why is there no forecast for my trip?', a: 'Forecasts cover the next five days. Check again closer to your trip date.' },
  { category: 'Safety', q: 'What should I do in an emergency?', a: 'Call 112 first. Once you are safe, contact RideIn support so we can follow up on the trip.' },
  { category: 'Drivers', q: 'How do I become a driver?', a: 'Visit the driver area to see what is required and get started.' },
];
