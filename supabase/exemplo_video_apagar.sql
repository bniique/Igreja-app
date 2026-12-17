-- Apaga as 4 festividades de exemplo do vídeo (rodar antes do lançamento).
delete from public.announcements
 where id in ('e0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000002',
              'e0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000004');
