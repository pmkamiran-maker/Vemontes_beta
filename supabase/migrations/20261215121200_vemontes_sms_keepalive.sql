-- Keep the refresh token alive even during periods without customers. No credentials in cron.
select cron.schedule('vemontes-sms-keepalive','*/5 * * * *',$job$
  select net.http_get(url:='https://asauigcrqgwixrjaebqc.supabase.co/functions/v1/vemontes-sms/status', timeout_milliseconds:=10000);
$job$);