insert into public.message_templates (kind, title, body, sort) values
('whatsapp','Order received','Hi {buyer}! 🎄 Thanks for your order {order_no} for {colleague}. Please pay the advance of {amount} via UPI to confirm. Track your order: {status_link}',1),
('whatsapp','Payment reminder','Hi {buyer}, a gentle reminder for order {order_no}: {amount} is pending. UPI: {upi_id}. Thank you! 🙏',2),
('whatsapp','Gift is ready','Hi {buyer}! 🎁 {colleague}''s gift (order {order_no}) is packed and ready. Balance due: {balance}. When should I deliver?',3),
('whatsapp','Delivered – thank you','Delivered! 🎅 Hope {colleague} loves the gift. Thank you for choosing {business}, {buyer}!',4),
('gift_note','Warm & fun','Dear {colleague}, I noticed how you light up the office {likes_phrase}. {funny_line} Merry Christmas — from your Secret Santa 🎅',1),
('gift_note','Short & sweet','{colleague}, this one''s for you — because {funny_line} Happy holidays! 🎄',2),
('gift_note','Cheeky','Hey {colleague}! Santa heard you''re obsessed with {likes_list}. {funny_line} Enjoy! 😄🎁',3);
