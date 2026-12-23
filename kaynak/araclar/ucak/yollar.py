"""Uçak modeli araçlarının klasörleri. Ham modeller (FlightGear / FR24, GPLv2) depoda yok; CINAIR_MODEL ile göster."""
import os
BURA=os.path.dirname(os.path.abspath(__file__)); KK=os.path.normpath(BURA+'/../..'); DEPO=os.path.dirname(KK)
MODEL=os.environ.get('CINAIR_MODEL','/tmp/cinair_modeller')      # içinde ham/ ve fr24/models/ olmalı
CIKTI=KK+'/modeller/ucak'                                          # üretilen .glb (siteye u/ olarak kopyalanır) ve meta
GECICI='/tmp/cinair_gecici'
